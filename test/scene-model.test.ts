// The scene-referred model against libre-dt-lab's own code
// (test/reference/scene_ref.c compiled by gcc): what commit_params solves and
// what process() makes of linear Rec.709 pixels agree bit for bit, in both
// colour spaces, with every exposure reference, with smoothing, at every
// special case of the solve, with a pending calibration either way round, and
// for every preset.

import { describe, expect, it } from "vitest";
import {
  COLORCHECKER_LAB,
  DEFAULT_PARAMS,
  RGB_FROM_XYZ,
  XYZ_D50_TO_SRGB,
  XYZ_FROM_RGB,
  SRGB_TO_XYZ_D50,
  labFromXyz,
  mapLab,
  mapScene,
  previewParams,
  processScenePixel,
  solve,
  xyzFromLab,
  type Params,
  type Vec3,
} from "../src/model";
import {
  measuredXyzOf,
  previewOf,
  sceneCases,
  sceneInputs,
  sceneMatrixIn,
  sceneMatrixOut,
  sceneOutAt,
  sceneParamsOf,
  scenePresets,
  type SceneCase,
} from "./support/scene-vectors";

const all = [...sceneCases, ...scenePresets];

/** The params commit_params solves: the edit's, or a pending calibration's. */
function effective(c: SceneCase): Params {
  const p = sceneParamsOf(c);
  const preview = previewOf(c);
  return preview ? previewParams(p, preview) : p;
}

const same = (a: number, b: number) => Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b));

describe("the work profile", () => {
  it("is the extension's matrix and its inverse, as floats", () => {
    expect(Array.from(XYZ_FROM_RGB)).toEqual(sceneMatrixIn);
    expect(Array.from(RGB_FROM_XYZ)).toEqual(sceneMatrixOut);
    expect(Array.from(XYZ_FROM_RGB)).toEqual(SRGB_TO_XYZ_D50.map(Math.fround));
    expect(Array.from(RGB_FROM_XYZ)).toEqual(XYZ_D50_TO_SRGB.map(Math.fround));
  });
});

describe("the reference cases", () => {
  const names = sceneCases.map((c) => c.name);

  it("cover both colour spaces, every exposure reference and smoothing", () => {
    expect(new Set(sceneCases.map((c) => c.colorspace))).toEqual(new Set([0, 1]));
    expect(new Set(sceneCases.filter((c) => c.colorspace === 1).map((c) => c.anchor))).toEqual(new Set([0, 1, 2]));
    expect(new Set(sceneCases.map((c) => c.smoothness))).toEqual(new Set([0, Math.fround(0.3), 1]));
    for (const n of [0, 1, 2, 3, 4, 5, 24, 48, 49]) {
      expect(names).toContain(`Lab, ${n} patches, white patch, smoothness 0`);
      for (const anchor of ["white patch", "middle grey", "no anchor"]) expect(names).toContain(`XYZ, ${n} patches, ${anchor}, smoothness 0`);
    }
  });

  it("cover a pending calibration either way round, and one whose XYZ wasn't kept", () => {
    const measured = sceneCases.filter((c) => c.measurement);
    expect(measured.some((c) => c.measurement?.as_target && c.colorspace === 1)).toBe(true);
    expect(measured.some((c) => !c.measurement?.as_target && c.colorspace === 1)).toBe(true);
    expect(measured.some((c) => !c.measurement?.xyz_valid)).toBe(true);
    expect(measured.some((c) => c.colorspace === 0)).toBe(true);
  });

  it("run on pixels past white and below black", () => {
    expect(sceneInputs.some((rgb) => rgb.some((v) => v > 1))).toBe(true);
    expect(sceneInputs.some((rgb) => rgb.some((v) => v < 0))).toBe(true);
  });
});

describe("solve, against libre-dt-lab's commit_params", () => {
  for (const c of all) {
    it(c.name, () => {
      const s = solve(effective(c), measuredXyzOf(c));
      expect(s.count).toBe(c.solved_patches);
      expect(s.sources.flat()).toEqual(c.source_Lab);
      expect(Array.from(s.coeff[0])).toEqual(c.coeff_L);
      expect(Array.from(s.coeff[1])).toEqual(c.coeff_a);
      expect(Array.from(s.coeff[2])).toEqual(c.coeff_b);
      expect(s.scaleIn).toBe(c.scale_in);
      expect(s.scaleOut).toBe(c.scale_out);
    });
  }
});

describe("mapScene, against libre-dt-lab's process", () => {
  for (const c of all) {
    it(c.name, () => {
      const s = solve(effective(c), measuredXyzOf(c));
      const wrong = sceneInputs.filter((rgb, i) => {
        const got = mapScene(s, rgb);
        const want = sceneOutAt(c, i);
        return !got.every((v, k) => same(v, want[k]));
      });
      expect(wrong).toEqual([]);
    });
  }
});

describe("solve's cases", () => {
  it("keeps the scales at 1 in Lab", () => {
    const s = solve({ ...DEFAULT_PARAMS, colourSpace: "lab" });
    expect([s.scaleIn, s.scaleOut]).toEqual([1, 1]);
  });

  it("normalises by the white patch's Y in XYZ, and puts the exposure back", () => {
    const s = solve(DEFAULT_PARAMS);
    const white = xyzFromLab(COLORCHECKER_LAB[18].map(Math.fround) as unknown as Vec3);
    expect(s.scaleOut).toBe(white[1]);
    expect(s.scaleIn).toBe(Math.fround(1 / white[1]));
  });

  it("uses the measured XYZ only in XYZ, on the measured side", () => {
    const p: Params = { ...DEFAULT_PARAMS, patches: DEFAULT_PARAMS.patches.slice(0, 6) };
    const xyz: Vec3[] = p.patches.map((k) => {
      const v = xyzFromLab(k.source);
      return [v[0] * 0.5, v[1] * 0.5, v[2] * 0.5];
    });
    const plain = solve(p);
    expect(solve(p, { xyz, asTarget: false }).scaleOut).not.toBe(plain.scaleOut);
    expect(solve(p, { xyz, asTarget: true }).scaleOut).toBe(plain.scaleOut);
    const lab: Params = { ...p, colourSpace: "lab" };
    expect(solve(lab, { xyz, asTarget: false })).toEqual(solve(lab));
  });

  it("keeps a single patch's channels finite where its source is zero", () => {
    const s = solve({ ...DEFAULT_PARAMS, colourSpace: "lab", patches: [{ source: [50, 0, 0], target: [55, 3, -2] }] });
    for (const c of s.coeff) expect(Array.from(c).every(Number.isFinite)).toBe(true);
  });

  it("smooths without losing the identity", () => {
    const p: Params = { ...DEFAULT_PARAMS, smoothness: 1 };
    const s = solve(p);
    for (const source of s.sources) {
      const got = mapLab(s, source);
      for (let c = 0; c < 3; c++) expect(got[c]).toBeCloseTo(source[c], 3);
    }
  });
});

describe("previewParams", () => {
  const measuredLab: Vec3[] = COLORCHECKER_LAB.map(([L, a, b]) => [L - 3, a + 1, b - 1]);
  const preview = { measuredLab, referenceLab: COLORCHECKER_LAB, asTarget: false, coloursOnly: false };

  it("takes the measurement as the source and the chart as the target", () => {
    const p = previewParams(DEFAULT_PARAMS, preview);
    expect(p.patches.map((k) => k.source)).toEqual(measuredLab);
    expect(p.patches.map((k) => k.target)).toEqual(COLORCHECKER_LAB);
    expect([p.colourSpace, p.anchor, p.smoothness]).toEqual(["xyz", "white", 0]);
  });

  it("swaps them to measure a look", () => {
    const p = previewParams(DEFAULT_PARAMS, { ...preview, asTarget: true });
    expect(p.patches.map((k) => k.source)).toEqual(COLORCHECKER_LAB);
    expect(p.patches.map((k) => k.target)).toEqual(measuredLab);
  });

  it("keeps the source's lightness for colours only", () => {
    const p = previewParams(DEFAULT_PARAMS, { ...preview, coloursOnly: true });
    p.patches.forEach((k) => expect(k.target[0]).toBe(k.source[0]));
  });

  it("stops at 49 patches", () => {
    const many = Array.from({ length: 60 }, (): Vec3 => [50, 0, 0]);
    expect(previewParams(DEFAULT_PARAMS, { ...preview, measuredLab: many, referenceLab: many }).patches).toHaveLength(49);
  });
});

describe("the float Lab conversions", () => {
  it("round-trip within float precision", () => {
    for (const xyz of [
      [0.2, 0.3, 0.1],
      [0.9642, 1, 0.8249],
      [0.001, 0.002, 0.0005],
      [2.5, 3, 1.5],
    ] as Vec3[]) {
      const back = xyzFromLab(labFromXyz(xyz));
      for (let k = 0; k < 3; k++) expect(back[k]).toBeCloseTo(xyz[k], 5);
    }
  });

  it("leave a pixel alone with idle params", () => {
    expect(processScenePixel(DEFAULT_PARAMS, [0.3, 1.6, -0.2])).toEqual([0.3, 1.6, -0.2]);
  });

  it("carry a pixel through the spline otherwise", () => {
    const p: Params = { ...DEFAULT_PARAMS, patches: DEFAULT_PARAMS.patches.map((k, i) => (i === 6 ? { ...k, target: [70, 40, 60] } : k)) };
    expect(processScenePixel(p, [0.5, 0.2, 0.05])).toEqual(mapScene(solve(p), [0.5, 0.2, 0.05]));
  });
});
