// The scene-referred stage's inline GLSL (src/scene-stage.ts) transcribed
// line for line into TypeScript, reading only what the shader reads: the
// bag's uniforms, as the GPU holds them (float32), and the constants it
// declares. Unit tests can't run GLSL; this checks that what sceneBagPatch
// writes, carried the way the shader carries it, gives libre-dt-lab's result.
// `round` is the arithmetic: Math.fround for a GPU's float, or the identity
// for exact sums; `cbrt` stands for the shader's pow(t, 1.0 / 3.0). Keep it
// in step with the shader.

import { LAB_FLOAT, LN2, R2_FLOOR, RGB_FROM_XYZ, XYZ_FROM_RGB, fastlog2, type Vec3 } from "../../src/model";
import { SPLINE_SPLIT, sceneKey, type SceneKey } from "../../src/scene-params";

type Round = (v: number) => number;

export interface MirrorOptions {
  round?: Round;
  cbrt?: (x: number) => number;
  /** Math.log2 in place of the fast logarithm, to measure how much it
   *  matters. */
  exactLog?: boolean;
}

const correctlyRoundedCbrt = (x: number) => Math.fround(Math.cbrt(x));

/** The inline block on one linear Rec.709 pixel, from the bag. */
export function shaderScene(bag: Readonly<Record<string, unknown>>, rgb: Vec3, options: MirrorOptions = {}): Vec3 {
  const round = options.round ?? Math.fround;
  const cbrt = options.cbrt ?? correctlyRoundedCbrt;
  const log2 = options.exactLog ? Math.log2 : fastlog2;
  const get = (key: SceneKey) => (bag[sceneKey(key)] as number[]).map(round);
  const count = bag[sceneKey("count")] as number;
  const spline = get("spline");
  const splineHigh = get("splineHigh");
  const affine = get("affine");
  const scale = get("scale");
  const { epsilon, kappa, cbrtEpsilon, white, whiteInverse } = LAB_FLOAT;

  // csXyzFromRgb, csRgbFromXyz: the matrix times the vector, a row at a time
  const mul = (m: Float32Array, v: readonly number[]): Vec3 => {
    const row = (r: number) => round(round(round(m[3 * r] * v[0]) + round(m[3 * r + 1] * v[1])) + round(m[3 * r + 2] * v[2]));
    return [row(0), row(1), row(2)];
  };
  // csF, csLabFromXyz
  const labF = (t: number) => (t > epsilon ? cbrt(t) : round(round(round(kappa * t) + 16) / 116));
  const labFromXyz = (xyz: Vec3): Vec3 => {
    const fx = labF(round(xyz[0] * whiteInverse[0]));
    const fy = labF(round(xyz[1] * whiteInverse[1]));
    const fz = labF(round(xyz[2] * whiteInverse[2]));
    return [round(round(116 * fy) - 16), round(500 * round(fx - fy)), round(-200 * round(fz - fy))];
  };
  // csFInv, csXyzFromLab
  const labFInv = (v: number) => (v > cbrtEpsilon ? round(round(v * v) * v) : round(round(round(116 * v) - 16) / kappa));
  const xyzFromLab = (lab: Vec3): Vec3 => {
    const fy = round(round(lab[0] + 16) * LAB_FLOAT.L);
    const fx = round(round(lab[1] * LAB_FLOAT.a) + fy);
    const fz = round(round(lab[2] * LAB_FLOAT.b) + fy);
    return [round(labFInv(fx) * white[0]), round(labFInv(fy) * white[1]), round(labFInv(fz) * white[2])];
  };
  // csAffine
  const affineRow = (r: number, x: Vec3): number =>
    round(affine[4 * r] + round(round(round(affine[4 * r + 1] * x[0]) + round(affine[4 * r + 2] * x[1])) + round(affine[4 * r + 3] * x[2])));
  // csKernel
  const kernel = (x: Vec3, y: Vec3): number => {
    const d = [round(x[0] - y[0]), round(x[1] - y[1]), round(x[2] - y[2])];
    const r2 = round(round(round(d[0] * d[0]) + round(d[1] * d[1])) + round(d[2] * d[2]));
    return round(r2 * round(LN2 * log2(r2 > R2_FLOOR ? r2 : R2_FLOOR)));
  };

  const lin = rgb.map(round);
  const xyz = mul(XYZ_FROM_RGB, lin);
  const csIn = labFromXyz([round(xyz[0] * scale[0]), round(xyz[1] * scale[0]), round(xyz[2] * scale[0])]);
  const csOut = [affineRow(0, csIn), affineRow(1, csIn), affineRow(2, csIn)];
  const add = (w: Vec3, phi: number) => {
    for (let c = 0; c < 3; c++) csOut[c] = round(csOut[c] + round(w[c] * phi));
  };
  // csAddPair, over the rows of `spline` and then `splineHigh`
  const addPair = (rows: number[], p: number) => {
    const A = rows.slice(12 * p, 12 * p + 4);
    const B = rows.slice(12 * p + 4, 12 * p + 8);
    const C = rows.slice(12 * p + 8, 12 * p + 12);
    add([A[3], B[0], B[1]], kernel(csIn, [A[0], A[1], A[2]]));
    add([C[1], C[2], C[3]], kernel(csIn, [B[2], B[3], C[0]]));
  };
  for (let p = 0; p < spline.length / 12; p++) {
    if (2 * p >= count) break;
    addPair(spline, p);
  }
  for (let q = 0; q < splineHigh.length / 12; q++) {
    if (SPLINE_SPLIT + 2 * q >= count) break;
    addPair(splineHigh, q);
  }
  const back = xyzFromLab([csOut[0], csOut[1], csOut[2]]);
  return mul(RGB_FROM_XYZ, [round(back[0] * scale[1]), round(back[1] * scale[1]), round(back[2] * scale[1])]);
}
