// The param-bag contract: what sceneBagPatch writes is what readSceneParams
// reads back, the solved spline (split over two arrays) and the exposure
// scales ride along for the shader, a channel that isn't finite stays the
// identity, and a bag nobody wrote (or a damaged one) reads as the defaults.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, LAB_SETTINGS, MAX_PATCHES, solve, xyzFromLab, type Params, type Solution, type Vec3 } from "../src/model";
import { PRESETS } from "../src/presets";
import {
  EXT_ID,
  SCENE_DATA_KEYS,
  SCENE_KEYS,
  SCENE_STAGE_ID,
  SCENE_UNIFORM_KEYS,
  SPLINE_HIGH_ROWS,
  SPLINE_ROWS,
  SPLINE_SPLIT,
  SPLINE_STRIDE,
  readSceneParams,
  safeSolution,
  sceneBagPatch,
  sceneKey,
  sceneResetPatch,
  type SceneKey,
} from "../src/scene-params";

const at = (bag: Record<string, unknown>, key: SceneKey) => bag[sceneKey(key)];
const flat = (bag: Record<string, unknown>, key: SceneKey) => at(bag, key) as number[];

function moved(over: Partial<Params> = {}): Params {
  return {
    ...DEFAULT_PARAMS,
    patches: DEFAULT_PARAMS.patches.map((p, k) => (k % 5 === 0 ? { ...p, target: [p.target[0] + 3, p.target[1] - 4, p.target[2] + 2] as Vec3 } : p)),
    ...over,
  };
}

describe("keys", () => {
  it("live under the scene stage's id", () => {
    expect(SCENE_STAGE_ID).toBe(`${EXT_ID}.scene`);
    expect(sceneKey("count")).toBe(`${SCENE_STAGE_ID}.count`);
    expect(SCENE_KEYS).toEqual([...SCENE_UNIFORM_KEYS, ...SCENE_DATA_KEYS]);
    expect(Object.keys(sceneBagPatch(DEFAULT_PARAMS)).sort()).toEqual(SCENE_KEYS.map(sceneKey).sort());
  });

  it("split into what the shader reads and what only the panel reads", () => {
    expect(SCENE_UNIFORM_KEYS).toEqual(["active", "count", "spline", "splineHigh", "affine", "scale"]);
    expect(SCENE_DATA_KEYS).toEqual(["source", "target", "colourSpace", "anchor", "smoothness"]);
  });
});

describe("sceneBagPatch", () => {
  it("writes the defaults as idle: the renderer leaves the stage out", () => {
    const bag = sceneBagPatch(DEFAULT_PARAMS);
    expect(at(bag, "active")).toBe(0);
    expect(at(bag, "count")).toBe(24);
    expect([at(bag, "colourSpace"), at(bag, "anchor"), at(bag, "smoothness")]).toEqual([1, 0, 0]);
  });

  it("is active once a target leaves its source", () => {
    expect(at(sceneBagPatch(moved()), "active")).toBe(1);
  });

  it("codes the colour space and anchor as numbers", () => {
    expect(at(sceneBagPatch(moved({ colourSpace: "lab" })), "colourSpace")).toBe(0);
    expect(at(sceneBagPatch(moved({ anchor: "grey" })), "anchor")).toBe(1);
    expect(at(sceneBagPatch(moved({ anchor: "none" })), "anchor")).toBe(2);
    expect(at(sceneBagPatch(moved({ smoothness: 0.25 })), "smoothness")).toBe(0.25);
  });

  it("packs each patch's solved source and weights in six floats", () => {
    const p = moved();
    const s = solve(p);
    const bag = sceneBagPatch(p);
    const spline = flat(bag, "spline");
    expect(spline).toHaveLength(4 * SPLINE_ROWS);
    s.sources.forEach((source, k) => {
      expect(spline.slice(SPLINE_STRIDE * k, SPLINE_STRIDE * k + 6)).toEqual([...source, s.coeff[0][k], s.coeff[1][k], s.coeff[2][k]]);
    });
    expect(flat(bag, "splineHigh").every((v) => v === 0)).toBe(true);
  });

  it("puts the first 24 patches in spline and the rest in splineHigh, the last pair's second zero", () => {
    const patches = PRESETS[1].params.patches;
    expect(patches).toHaveLength(MAX_PATCHES);
    const p: Params = { ...DEFAULT_PARAMS, patches: patches.map((k, i) => (i % 7 === 0 ? { ...k, target: [k.target[0] + 2, k.target[1], k.target[2]] as Vec3 } : k)) };
    const s = solve(p);
    const bag = sceneBagPatch(p);
    const spline = flat(bag, "spline");
    const high = flat(bag, "splineHigh");
    expect(SPLINE_SPLIT).toBe(24);
    expect(high).toHaveLength(4 * SPLINE_HIGH_ROWS);
    const packed = (k: number) => [...s.sources[k], s.coeff[0][k], s.coeff[1][k], s.coeff[2][k]];
    for (let k = 0; k < SPLINE_SPLIT; k++) expect(spline.slice(SPLINE_STRIDE * k, SPLINE_STRIDE * (k + 1))).toEqual(packed(k));
    for (let k = SPLINE_SPLIT; k < MAX_PATCHES; k++) {
      const i = SPLINE_STRIDE * (k - SPLINE_SPLIT);
      expect(high.slice(i, i + SPLINE_STRIDE)).toEqual(packed(k));
    }
    expect(high.slice(SPLINE_STRIDE * (MAX_PATCHES - SPLINE_SPLIT)).every((v) => v === 0)).toBe(true);
  });

  it("writes the affine part a row per channel, and the scales", () => {
    const p = moved();
    const s = solve(p);
    const N = s.count;
    const bag = sceneBagPatch(p);
    expect(flat(bag, "affine")).toEqual(s.coeff.flatMap((c) => [c[N], c[N + 1], c[N + 2], c[N + 3]]));
    expect(flat(bag, "scale")).toEqual([s.scaleIn, s.scaleOut, 0, 0]);
    expect(flat(sceneBagPatch(moved({ colourSpace: "lab" })), "scale")).toEqual([1, 1, 0, 0]);
  });

  it("keeps the user's patches, three floats each, beside the solution", () => {
    const p = moved();
    const bag = sceneBagPatch(p);
    expect(flat(bag, "source")).toEqual(p.patches.flatMap((k) => [...k.source]));
    expect(flat(bag, "target")).toEqual(p.patches.flatMap((k) => [...k.target]));
  });

  it("solves from a pending measurement's XYZ when given it", () => {
    const p = moved();
    const xyz = p.patches.map((k): Vec3 => {
      const v = xyzFromLab(k.source);
      return [v[0] * 0.5, v[1] * 0.5, v[2] * 0.5];
    });
    const measured = { xyz, asTarget: false };
    expect(flat(sceneBagPatch(p, measured), "scale")).toEqual([solve(p, measured).scaleIn, solve(p, measured).scaleOut, 0, 0]);
    expect(flat(sceneBagPatch(p, measured), "source")).toEqual(flat(sceneBagPatch(p), "source"));
  });

  it("writes only finite uniforms for a single grey patch", () => {
    const bag = sceneBagPatch({ ...LAB_SETTINGS, patches: [{ source: [50, 0, 0], target: [60, 5, 20] }] });
    for (const key of ["spline", "splineHigh", "affine", "scale"] as const) expect(flat(bag, key).every(Number.isFinite)).toBe(true);
  });
});

describe("safeSolution", () => {
  const solution = (L: number[], a: number[], b: number[]): Solution => ({
    count: 1,
    sources: [[50, 0, 10]],
    coeff: [Float32Array.from(L), Float32Array.from(a), Float32Array.from(b)],
  });

  it("puts a channel that isn't finite back to the identity", () => {
    const s = safeSolution(solution([0, 0, 1.2, 0, 0], [Number.NaN, 0, 0, Number.POSITIVE_INFINITY, 0], [0, 0, 0, 0, 2]));
    expect(Array.from(s.coeff[0])).toEqual([0, 0, 1.2000000476837158, 0, 0]);
    expect(Array.from(s.coeff[1])).toEqual([0, 0, 0, 1, 0]);
    expect(Array.from(s.coeff[2])).toEqual([0, 0, 0, 0, 2]);
  });

  it("returns a finite solution as it is", () => {
    const s = solve(moved());
    expect(safeSolution(s)).toBe(s);
  });
});

describe("readSceneParams", () => {
  it("reads back what sceneBagPatch wrote, for every preset and setting", () => {
    const all: Params[] = [
      DEFAULT_PARAMS,
      moved(),
      moved({ colourSpace: "lab", anchor: "none", smoothness: 0.5 }),
      moved({ anchor: "grey", smoothness: 1 }),
      { ...DEFAULT_PARAMS, patches: [] },
      ...PRESETS.map((pr) => pr.params),
    ];
    for (const p of all) {
      expect(readSceneParams(sceneBagPatch(p))).toEqual({ ...p, patches: p.patches.map((k) => ({ source: [...k.source], target: [...k.target] })) });
    }
  });

  it("reads an empty bag as the defaults", () => {
    expect(readSceneParams({})).toEqual(DEFAULT_PARAMS);
  });

  it("reads a damaged bag as the defaults", () => {
    const bag = sceneBagPatch(moved());
    const damaged: Record<string, unknown>[] = [
      { [sceneKey("count")]: 50 },
      { [sceneKey("count")]: 2.5 },
      { [sceneKey("count")]: 23 },
      { [sceneKey("source")]: [1, 2, 3] },
      { [sceneKey("target")]: flat(bag, "target").map((v, i) => (i === 5 ? Number.NaN : v)) },
      { [sceneKey("colourSpace")]: 2 },
      { [sceneKey("anchor")]: 3 },
      { [sceneKey("anchor")]: "white" },
      { [sceneKey("smoothness")]: 1.5 },
      { [sceneKey("smoothness")]: Number.NaN },
    ];
    for (const d of damaged) expect(readSceneParams({ ...bag, ...d })).toEqual(DEFAULT_PARAMS);
  });

  it("sceneResetPatch writes the defaults", () => {
    expect(sceneResetPatch()).toEqual(sceneBagPatch(DEFAULT_PARAMS));
  });
});
