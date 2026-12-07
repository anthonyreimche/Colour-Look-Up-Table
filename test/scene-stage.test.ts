// The scene-referred stage runs on every photo, so at its defaults it must
// leave the image as it was. Unit tests can't run GLSL; these hold the parts
// that make the idle stage a no-op, its place in the pipeline, the uniforms
// the bag binds and their budget, a shader shape Direct3D 11 links, and,
// through a line-for-line mirror of the inline block, that what the shader
// carries from the bag is libre-dt-lab's result.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, FASTLOG2, LAB_FLOAT, LN2, R2_FLOOR, RGB_FROM_XYZ, XYZ_FROM_RGB, mapScene, previewParams, solve, type Vec3 } from "../src/model";
import {
  AFFINE_ROWS,
  SCENE_DATA_KEYS,
  SCENE_STAGE_ID,
  SCENE_UNIFORM_KEYS,
  SPLINE_HIGH_ROWS,
  SPLINE_ROWS,
  sceneBagPatch,
} from "../src/scene-params";
import { glslLiteral, sceneStage } from "../src/scene-stage";
import { shaderScene } from "./support/scene-shader-mirror";
import { measuredXyzOf, previewOf, sceneCases, sceneInputs, sceneOutAt, sceneParamsOf, scenePresets, type SceneCase } from "./support/scene-vectors";

const stage = sceneStage();
const glsl = `${stage.helpers}
${stage.glsl}`;

function loopBodies(src: string): string[] {
  return [...src.matchAll(/\bfor\s*\(/g)].map((m) => {
    const open = src.indexOf("{", m.index);
    let depth = 0;
    let end = open;
    for (; end < src.length; end++) {
      if (src[end] === "{") depth++;
      else if (src[end] === "}" && --depth === 0) break;
    }
    return src.slice(open + 1, end);
  });
}

const functionNames = (src: string | undefined) => [...(src ?? "").matchAll(/^\s*highp\s+\w+\s+(\w+)\s*\(/gm)].map((m) => m[1]);

describe("sceneStage", () => {
  it("sits in the scene-linear phase at 60: after Channel Mixer and Tone Equalizer, before the creative colour tools", () => {
    expect(stage.id).toBe(SCENE_STAGE_ID);
    expect(stage.phase).toBe("scene-linear");
    expect(stage.priority).toBe(60);
  });

  it("asks for linear Rec.709, the work profile upstream's matrix is for", () => {
    expect(stage.space).toEqual({ encoding: "linear", primaries: "rec709" });
  });

  it("declares one uniform per key the shader reads, defaulting to the defaults' bag values", () => {
    expect(stage.uniforms.map((u) => u.key)).toEqual([...SCENE_UNIFORM_KEYS]);
    const patch = sceneBagPatch(DEFAULT_PARAMS);
    for (const u of stage.uniforms) expect(u.default).toEqual(patch[`${SCENE_STAGE_ID}.${u.key}`]);
  });

  it("types the uniforms as the shader reads them", () => {
    const types = Object.fromEntries(stage.uniforms.map((u) => [u.key, [u.glslType, u.length]]));
    expect(types).toEqual({
      active: ["int", undefined],
      count: ["int", undefined],
      spline: ["vec4", SPLINE_ROWS],
      splineHigh: ["vec4", SPLINE_HIGH_ROWS],
      affine: ["vec4", AFFINE_ROWS],
      scale: ["vec4", undefined],
    });
  });

  it("declares the settings as data keys that show as the panel's controls do", () => {
    const declared = Object.fromEntries((stage.dataKeys ?? []).flatMap((k) => (typeof k === "string" ? [] : [[k.key, k]])));
    expect(declared.colourSpace).toMatchObject({ glslType: "int", default: 1, display: { options: ["CIE Lab", "CIE XYZ"] } });
    expect(declared.anchor).toMatchObject({ glslType: "int", default: 0, display: { options: ["White patch", "Middle grey", "None"] } });
    expect(declared.smoothness).toMatchObject({ glslType: "float", default: 0, range: { min: 0, max: 1 }, display: { scale: 100, decimals: 1 } });
    expect(Object.keys(declared)).toEqual(["colourSpace", "anchor", "smoothness"]);
  });

  // The shared budget (224 vec4 rows at WebGL 2's minimum) pays 81 rows a
  // copy: the 49 patches' 75 rows, split 36 and 39, and six more. The
  // patches and settings the panel reads cost nothing.
  it("declares 81 uniform rows, the panel's params as data keys", () => {
    expect([SPLINE_ROWS, SPLINE_HIGH_ROWS]).toEqual([36, 39]);
    expect(stage.uniforms.reduce((sum, u) => sum + (u.length ?? 1), 0)).toBe(81);
    expect((stage.dataKeys ?? []).map((k) => (typeof k === "string" ? k : k.key))).toEqual([...SCENE_DATA_KEYS]);
    for (const key of SCENE_DATA_KEYS) expect(glsl).not.toMatch(new RegExp(`\\b${key}\\b`));
  });

  // Safelight refuses an extension's stage whose uniform array runs past 64
  // elements (MAX_UNIFORM_LENGTH); only official stages may run longer.
  it("keeps every uniform array within MAX_UNIFORM_LENGTH, 64 elements", () => {
    for (const u of stage.uniforms) if (u.length !== undefined) expect(u.length, u.key).toBeLessThanOrEqual(64);
  });

  it("is dormant, left out of the program, while every target sits on its source", () => {
    expect(stage.dormantWhen).toEqual({ active: 0 });
    expect(sceneBagPatch(DEFAULT_PARAMS)[`${SCENE_STAGE_ID}.active`]).toBe(0);
  });

  it("only writes the pixel inside the branch the active flag guards", () => {
    const body = stage.glsl;
    const branch = body.indexOf("if (active != 0)");
    expect(branch).toBeGreaterThan(0);
    expect(body.match(/\blin\s*=/g)).toHaveLength(1);
    expect(body.indexOf("lin =")).toBeGreaterThan(branch);
  });

  it("names none of its helpers, parameters or locals after a uniform", () => {
    expect(functionNames(stage.helpers).length).toBeGreaterThan(5);
    const code = (stage.helpers ?? "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/\b(?:active|count|spline|splineHigh|affine|scale)\b/);
  });

  describe("a shader Direct3D 11 links, at a cost the GPU's watchdog never sees", () => {
    it("samples no texture", () => {
      expect(glsl).not.toMatch(/\btexture(?:Lod|Offset|Grad|Fetch)?\s*\(/);
    });

    it("declares no local arrays", () => {
      expect(glsl).not.toMatch(/\b(?:float|int|bool|[iu]?vec[234]|mat[234])\s*(?:\[[^\]]*\]\s*\w+|\w+\s*\[[^\]]*\])\s*[;=]/);
    });

    it("runs two loops, of 12 and 13 steps, one after the other and nested in nothing", () => {
      const loops = loopBodies(glsl);
      expect(loops).toHaveLength(2);
      for (const body of loops) expect(body).not.toMatch(/\b(?:for|while)\s*\(/);
      expect(stage.glsl).toMatch(/csP < 12;/);
      expect(stage.glsl).toMatch(/csQ < 13;/);
    });

    it("does the fast logarithm's bit casts in highp", () => {
      expect(stage.helpers).toMatch(/highp uint bits = floatBitsToUint\(x\)/);
      expect(stage.helpers).toMatch(/highp float mx = uintBitsToFloat/);
    });
  });

  it("formats every constant from the model's numbers", () => {
    for (const m of [XYZ_FROM_RGB, RGB_FROM_XYZ]) for (const v of m) expect(stage.helpers).toContain(glslLiteral(v));
    const lab = [LAB_FLOAT.epsilon, LAB_FLOAT.kappa, LAB_FLOAT.cbrtEpsilon, LAB_FLOAT.a, LAB_FLOAT.L, LAB_FLOAT.b, ...LAB_FLOAT.white, ...LAB_FLOAT.whiteInverse];
    for (const v of [...lab, FASTLOG2.scale, FASTLOG2.bias, FASTLOG2.a, FASTLOG2.b, FASTLOG2.c, LN2, R2_FLOOR]) {
      expect(stage.helpers).toContain(glslLiteral(v));
      expect(Math.fround(Number(glslLiteral(v)))).toBe(v);
    }
  });

  it("is maskable and a global look in presets", () => {
    expect(stage.mask).toEqual({ maskable: true });
    expect(stage.presetScope).toBe("global");
  });
});

describe("the shader's path, mirrored", () => {
  const all = [...sceneCases, ...scenePresets];
  const bagOf = (c: SceneCase) => {
    const p = sceneParamsOf(c);
    const preview = previewOf(c);
    const measured = measuredXyzOf(c);
    const params = preview ? previewParams(p, preview) : p;
    return { bag: sceneBagPatch(params, measured), solution: solve(params, measured) };
  };
  const differs = (a: Vec3, b: Vec3) => a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2];

  it("equals the model bit for bit in float, for every case and preset", () => {
    for (const c of all) {
      const { bag, solution } = bagOf(c);
      const wrong = sceneInputs.filter((rgb) => differs(shaderScene(bag, rgb), mapScene(solution, rgb)));
      expect(wrong, c.name).toEqual([]);
    }
  });

  it("equals libre-dt-lab's output", () => {
    for (const c of all) {
      const { bag } = bagOf(c);
      const wrong = sceneInputs.filter((rgb, i) => differs(shaderScene(bag, rgb), sceneOutAt(c, i)));
      expect(wrong, c.name).toEqual([]);
    }
  });

  // A GPU may fuse and reorder, and its pow is no correctly rounded cube
  // root; carried exactly instead, every pixel between black and white still
  // lands within 1e-3 of upstream's (relative, past 1), for the params a
  // photo is edited with: not the calibration preview's raw measurements,
  // nor a single patch's divide by a near-zero source.
  it("barely moves when carried exactly instead of in float", () => {
    let worst = 0;
    for (const c of all) {
      if (c.measurement || c.num_patches === 1) continue;
      const { bag } = bagOf(c);
      sceneInputs.forEach((rgb, i) => {
        if (rgb.some((v) => v < 0 || v > 1)) return;
        const got = shaderScene(bag, rgb, { round: (v) => v, cbrt: Math.cbrt });
        const want = sceneOutAt(c, i);
        for (let k = 0; k < 3; k++) worst = Math.max(worst, Math.abs(got[k] - want[k]) / Math.max(1, Math.abs(want[k])));
      });
    }
    expect(worst).toBeLessThan(1e-3);
  });
});
