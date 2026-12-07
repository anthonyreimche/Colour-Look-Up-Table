// The GPU side: libre-dt-lab's color look up table as one inline fragment in
// the host's scene-linear phase, at priority 60. That is after Channel Mixer
// (20) and Tone Equalizer (50) and ahead of the creative colour tools, as
// darktable orders colorchecker after colour calibration and tone equalizer.
// There is no prepass and no texture: the work is per pixel.
//
// `lin` arrives as linear Rec.709, signed and unclamped, which is what
// upstream's work profile hands the module on a Rec.709 work profile. As
// upstream's process() does, the branch takes it to XYZ D50, multiplies by
// scaleIn, goes to Lab, maps it through the thin-plate spline, comes back to
// XYZ, multiplies by scaleOut and returns to RGB by the matrix's exact
// inverse. Values past white and below black keep their meaning all the way.
//
// The spline is solved on the CPU (scene-params.ts): the shader sums the
// affine part and each patch's weighted r² ln r², two patches a loop step,
// first from the `spline` rows (patches 1 to 24) and then from the
// `splineHigh` rows (25 to 49), in upstream's order, with darktable's fast
// logarithm, whose bit casts need highp. While every target sits on its
// source `active` is 0: the renderer leaves the stage out, and where it is in
// the program (a mask's copy, a build without dormancy) the branch is not
// taken, so the stage is a bit-exact no-op. Every constant is formatted from
// the model's numbers, so the shader and the CPU reference cannot drift.

import type { DataKeyDeclaration, GlslType, ProcessingStageContribution, UniformDeclaration } from "./safelight";
import { DEFAULT_PARAMS, FASTLOG2, LAB_FLOAT, LN2, MAX_PATCHES, R2_FLOOR, RGB_FROM_XYZ, XYZ_FROM_RGB } from "./model";
import {
  AFFINE_ROWS,
  ANCHOR_LABELS,
  COLOUR_SPACE_LABELS,
  SCENE_DATA_KEYS,
  SCENE_STAGE_ID,
  SCENE_UNIFORM_KEYS,
  SPLINE_HIGH_ROWS,
  SPLINE_ROWS,
  SPLINE_SPLIT,
  sceneBagPatch,
  sceneKey,
} from "./scene-params";

/** A GLSL float literal at full single precision, always with a decimal point
 *  (GLSL ES never promotes an integer literal to float). */
export function glslLiteral(v: number): string {
  const s = v.toPrecision(10);
  return s.includes("e") ? v.toExponential(9) : s.includes(".") ? s : `${s}.0`;
}

/** A row-major 3×3 as a GLSL mat3 constructor (column-major arguments). */
export function glslMat3(rowMajor: ArrayLike<number>): string {
  const cols = [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => glslLiteral(rowMajor[i]));
  return `mat3(${cols.join(", ")})`;
}

type SceneUniformKey = (typeof SCENE_UNIFORM_KEYS)[number];

/** Each array's loop steps, a pair of patches each. */
const PAIRS = String(SPLINE_ROWS / 3);
const HIGH_PAIRS = String(SPLINE_HIGH_ROWS / 3);
const L = {
  epsilon: glslLiteral(LAB_FLOAT.epsilon),
  kappa: glslLiteral(LAB_FLOAT.kappa),
  cbrtEpsilon: glslLiteral(LAB_FLOAT.cbrtEpsilon),
  white: `vec3(${LAB_FLOAT.white.map(glslLiteral).join(", ")})`,
  whiteInverse: `vec3(${LAB_FLOAT.whiteInverse.map(glslLiteral).join(", ")})`,
  a: glslLiteral(LAB_FLOAT.a),
  L: glslLiteral(LAB_FLOAT.L),
  b: glslLiteral(LAB_FLOAT.b),
};
const LOG = {
  scale: glslLiteral(FASTLOG2.scale),
  bias: glslLiteral(FASTLOG2.bias),
  a: glslLiteral(FASTLOG2.a),
  b: glslLiteral(FASTLOG2.b),
  c: glslLiteral(FASTLOG2.c),
};

// Helpers take everything as arguments, so a mask's copy of the stage shares
// them. The host rewrites the uniform keys (active, count, spline,
// splineHigh, affine, scale) at identifier boundaries here and in the inline
// block, so no local or parameter uses one of those names.
const HELPERS = `
highp vec3 csXyzFromRgb(highp vec3 rgb) {
  const mat3 toXyz = ${glslMat3(XYZ_FROM_RGB)};
  return toXyz * rgb;
}
highp vec3 csRgbFromXyz(highp vec3 xyz) {
  const mat3 toRgb = ${glslMat3(RGB_FROM_XYZ)};
  return toRgb * xyz;
}

// dt_XYZ_to_Lab and dt_Lab_to_XYZ, D50.
highp float csF(highp float t) {
  return t > ${L.epsilon} ? pow(t, 1.0 / 3.0) : (${L.kappa} * t + 16.0) / 116.0;
}
highp vec3 csLabFromXyz(highp vec3 xyz) {
  highp vec3 r = xyz * ${L.whiteInverse};
  highp float fx = csF(r.x);
  highp float fy = csF(r.y);
  highp float fz = csF(r.z);
  return vec3(116.0 * fy - 16.0, 500.0 * (fx - fy), -200.0 * (fz - fy));
}
highp float csFInv(highp float v) {
  return v > ${L.cbrtEpsilon} ? v * v * v : (116.0 * v - 16.0) / ${L.kappa};
}
highp vec3 csXyzFromLab(highp vec3 lab) {
  highp float fy = (lab.x + 16.0) * ${L.L};
  highp float fx = lab.y * ${L.a} + fy;
  highp float fz = lab.z * ${L.b} + fy;
  return vec3(csFInv(fx), csFInv(fy), csFInv(fz)) * ${L.white};
}

// darktable's fastlog2: the float's bits read as an integer give its
// exponent, and a rational fit of the mantissa does the rest.
highp float csFastLog2(highp float x) {
  highp uint bits = floatBitsToUint(x);
  highp float mx = uintBitsToFloat((bits & 0x007FFFFFu) | 0x3F000000u);
  highp float y = float(bits) * ${LOG.scale};
  return y - ${LOG.bias} - ${LOG.a} * mx - ${LOG.b} / (${LOG.c} + mx);
}

// One output channel's affine part: the constant, then the L, a and b terms,
// summed in upstream's order.
highp float csAffine(highp vec4 r, highp vec3 x) {
  return r.x + ((r.y * x.x + r.z * x.y) + r.w * x.z);
}

// The thin-plate radial function r² ln r², floored inside the logarithm.
highp float csKernel(highp vec3 x, highp vec3 y) {
  highp vec3 d = x - y;
  highp float r2 = d.x * d.x + d.y * d.y + d.z * d.z;
  return r2 * (${glslLiteral(LN2)} * csFastLog2(max(${glslLiteral(R2_FLOOR)}, r2)));
}

// Two patches' radial terms added to the sum, the first patch's and then the
// second's, from their three packed rows: each patch's colour, then its
// weights.
void csAddPair(inout highp vec3 acc, highp vec3 x, highp vec4 r0, highp vec4 r1, highp vec4 r2) {
  acc += vec3(r0.w, r1.xy) * csKernel(x, r0.xyz);
  acc += r2.yzw * csKernel(x, vec3(r1.zw, r2.x));
}
`;

const INLINE = `
{
  if (active != 0) {
    highp vec3 csIn = csLabFromXyz(csXyzFromRgb(lin) * scale.x);
    highp vec3 csOut = vec3(csAffine(affine[0], csIn), csAffine(affine[1], csIn), csAffine(affine[2], csIn));
    for (int csP = 0; csP < ${PAIRS}; csP++) {
      if (2 * csP >= count) break;
      csAddPair(csOut, csIn, spline[3 * csP], spline[3 * csP + 1], spline[3 * csP + 2]);
    }
    for (int csQ = 0; csQ < ${HIGH_PAIRS}; csQ++) {
      if (${SPLINE_SPLIT} + 2 * csQ >= count) break;
      csAddPair(csOut, csIn, splineHigh[3 * csQ], splineHigh[3 * csQ + 1], splineHigh[3 * csQ + 2]);
    }
    lin = csRgbFromXyz(csXyzFromLab(csOut) * scale.y);
  }
}
`;

type Scalar = { glslType: GlslType; range: { min: number; max: number; step?: number } };

const SCALARS: Partial<Record<SceneUniformKey, Scalar>> = {
  active: { glslType: "int", range: { min: 0, max: 1, step: 1 } },
  count: { glslType: "int", range: { min: 0, max: MAX_PATCHES, step: 1 } },
};

const LABELS: Record<SceneUniformKey, string> = {
  active: "active",
  count: "patches",
  spline: "patches 1 to 24 and their weights",
  splineHigh: "patches 25 to 49 and their weights",
  affine: "mapping base",
  scale: "exposure scales",
};

const ROWS: Partial<Record<SceneUniformKey, number>> = { spline: SPLINE_ROWS, splineHigh: SPLINE_HIGH_ROWS, affine: AFFINE_ROWS };

function uniforms(): UniformDeclaration[] {
  const defaults = sceneBagPatch(DEFAULT_PARAMS);
  return SCENE_UNIFORM_KEYS.map((key): UniformDeclaration => {
    const value = defaults[sceneKey(key)];
    const label = LABELS[key];
    const scalar = SCALARS[key];
    if (scalar) return { key, glslType: scalar.glslType, default: value, label, range: scalar.range };
    const length = ROWS[key];
    return length === undefined ? { key, glslType: "vec4", default: value, label } : { key, glslType: "vec4", length, default: value, label };
  });
}

/** The settings the panel shows, declared as the controls show them; the
 *  patches' own lists are plain data. */
function dataKeys(): (string | DataKeyDeclaration)[] {
  const defaults = sceneBagPatch(DEFAULT_PARAMS);
  return SCENE_DATA_KEYS.map((key): string | DataKeyDeclaration => {
    const value = defaults[sceneKey(key)];
    if (key === "colourSpace") return { key, glslType: "int", default: value as number, range: { min: 0, max: 1, step: 1 }, label: "colour space", display: { options: [...COLOUR_SPACE_LABELS] } };
    if (key === "anchor") return { key, glslType: "int", default: value as number, range: { min: 0, max: 2, step: 1 }, label: "exposure reference", display: { options: [...ANCHOR_LABELS] } };
    if (key === "smoothness") return { key, glslType: "float", default: value as number, range: { min: 0, max: 1, step: 0.005 }, label: "smoothness", display: { scale: 100, decimals: 1 } };
    return key;
  });
}

export function sceneStage(): ProcessingStageContribution {
  return {
    id: SCENE_STAGE_ID,
    name: "Colour Look Up Table",
    phase: "scene-linear",
    priority: 60,
    space: { encoding: "linear", primaries: "rec709" },
    glsl: INLINE,
    helpers: HELPERS,
    uniforms: uniforms(),
    dataKeys: dataKeys(),
    presetScope: "global",
    // A mask's copy runs at the defaults until one of its targets moves, so
    // the gate keeps an untouched mask bit-exact too.
    mask: { maskable: true },
    dormantWhen: { active: 0 },
  };
}
