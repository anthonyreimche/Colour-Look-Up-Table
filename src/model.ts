// darktable's color look up table, reimplemented. darktable's `colorchecker`
// IOP (GPL-3.0) maps colours in Lab: each of up to 49 patches takes a source
// colour to a target colour, and every other colour follows a thin-plate
// spline through those pairs, an affine map plus a radial term per patch,
// φ(r) = r² ln r², with r the Lab distance to the patch's source.
//
// The spline is solved from the params once (commit_params): a linear system
// in double precision whose coefficients are kept as floats. With four
// patches or fewer the system is singular, and darktable fits smaller
// affine maps instead, case by case. Per pixel (process) the affine part and
// the patches' radial terms are summed in float, with darktable's fast
// logarithm.
//
// The port is Christian Bouhon's rework in libre-dt-lab (solve, mapScene),
// which works on scene-linear RGB: a pixel goes to XYZ through the work
// profile, to Lab, through the spline and back. In its XYZ colour space the
// patches are normalised to an exposure anchor before the solve, so the
// mapping keeps the image's exposure; an optional ridge smooths the spline.
// The port follows it in the same order and precision, so it agrees with it
// bit for bit (test/reference/scene_ref.c).
//
// References: libre-dt-lab src/iop/colorchecker.c at dbf303b7f (params
// version 4); src/iop/gaussian_elimination.h, src/common/math.h (fastlog2,
// fastlog) and src/common/colorspaces_inline_conversions.h (Lab, D50).

export type Vec3 = readonly [number, number, number];

/** darktable's MAX_PATCHES: a 7×7 grid. */
export const MAX_PATCHES = 49;

export interface Patch {
  /** The colour the patch picks out, Lab. */
  source: Vec3;
  /** Where that colour goes, Lab. */
  target: Vec3;
}

export interface PatchSet {
  /** 0 to MAX_PATCHES of them, in grid order. */
  patches: readonly Patch[];
}

/** Where the spline is solved. "lab" takes the patches' Lab as it is; "xyz"
 *  normalises them to the exposure anchor first (upstream's "CIE XYZ"). The
 *  solve itself is in Lab either way. */
export type ColourSpace = "lab" | "xyz";

/** The patch whose luminance sets the exposure in XYZ: the brightest source,
 *  the source nearest middle grey, or none. */
export type Anchor = "white" | "grey" | "none";

/** libre-dt-lab's params, version 4. */
export interface Params extends PatchSet {
  colourSpace: ColourSpace;
  anchor: Anchor;
  /** 0 to 1: the ridge on the spline's radial part, as a share of the
   *  patches' mean radial term. 0 interpolates every patch exactly. */
  smoothness: number;
}

/** colorchecker_Lab: the 24 ColorChecker patches, from Argyll's
 *  ColorChecker.cie. */
export const COLORCHECKER_LAB: readonly Vec3[] = [
  [37.99, 13.56, 14.06], // dark skin
  [65.71, 18.13, 17.81], // light skin
  [49.93, -4.88, -21.93], // blue sky
  [43.14, -13.1, 21.91], // foliage
  [55.11, 8.84, -25.4], // blue flower
  [70.72, -33.4, -0.2], // bluish green
  [62.66, 36.07, 57.1], // orange
  [40.02, 10.41, -45.96], // purple red
  [51.12, 48.24, 16.25], // moderate red
  [30.33, 22.98, -21.59], // purple
  [72.53, -23.71, 57.26], // yellow green
  [71.94, 19.36, 67.86], // orange yellow
  [28.78, 14.18, -50.3], // blue
  [55.26, -38.34, 31.37], // green
  [42.1, 53.38, 28.19], // red
  [81.73, 4.04, 79.82], // yellow
  [51.94, 49.99, -14.57], // magenta
  [51.04, -28.63, -28.64], // cyan
  [96.54, -0.43, 1.19], // white
  [81.26, -0.64, -0.34], // neutral 8
  [66.77, -0.73, -0.5], // neutral 65
  [50.87, -0.15, -0.27], // neutral 5
  [35.66, -0.42, -1.23], // neutral 35
  [20.46, -0.08, -0.97], // black
];

function deepFreeze<P extends PatchSet>(p: P): Readonly<P> {
  for (const patch of p.patches) Object.freeze(patch);
  Object.freeze(p.patches);
  return Object.freeze(p);
}

/** What legacy_params gives params of versions 1 to 3, and what upstream's
 *  presets hold: Lab, the white patch, no smoothing. */
export const LAB_SETTINGS = Object.freeze({ colourSpace: "lab", anchor: "white", smoothness: 0 } as const);

/** init(): the 24 ColorChecker patches, each its own target, in XYZ against
 *  the white patch. darktable leaves the module off by default; at these
 *  params it changes nothing. */
export const DEFAULT_PARAMS: Readonly<Params> = deepFreeze({
  patches: COLORCHECKER_LAB.map((lab) => ({ source: lab, target: lab })),
  colourSpace: "xyz",
  anchor: "white",
  smoothness: 0,
});

/** Every target on its source: the mapping is the identity. */
export const isIdle = (p: PatchSet): boolean =>
  p.patches.every((k) => k.source[0] === k.target[0] && k.source[1] === k.target[1] && k.source[2] === k.target[2]);

// ── float arithmetic, as the C rounds it ────────────────────────────────────

const f = Math.fround;
const bits = new DataView(new ArrayBuffer(4));

/** fastlog2's constants, as the floats darktable writes them. */
export const FASTLOG2 = Object.freeze({
  scale: 1.1920928955078125e-7,
  bias: f(124.22551499),
  a: f(1.498030302),
  b: f(1.72587999),
  c: f(0.3520887068),
});
/** M_LN2f, fastlog's factor. */
export const LN2 = f(0.69314718055994530942);
/** kernel()'s floor on r² inside the logarithm. */
export const R2_FLOOR = f(1e-8);
const { bias: LOG_BIAS, a: LOG_A, b: LOG_B, c: LOG_C } = FASTLOG2;

/** math.h fastlog2: the float's exponent and a rational fit of its
 *  mantissa, good to about 1e-4. */
export function fastlog2(x: number): number {
  bits.setFloat32(0, x, true);
  const i = bits.getUint32(0, true);
  bits.setUint32(0, ((i & 0x007fffff) | 0x3f000000) >>> 0, true);
  const mx = bits.getFloat32(0, true);
  const y = f(f(i) * FASTLOG2.scale);
  return f(f(f(y - LOG_BIAS) - f(LOG_A * mx)) - f(LOG_B / f(LOG_C + mx)));
}

/** kernel(): the thin-plate radial function r² ln r², from the squared Lab
 *  distance, floored at 1e-8 inside the logarithm. */
export function kernel(x: Vec3, y: Vec3): number {
  const d0 = f(x[0] - y[0]);
  const d1 = f(x[1] - y[1]);
  const d2 = f(x[2] - y[2]);
  const r2 = f(f(f(d0 * d0) + f(d1 * d1)) + f(d2 * d2));
  return f(r2 * f(LN2 * fastlog2(r2 > R2_FLOOR ? r2 : R2_FLOOR)));
}

// ── gaussian_elimination.h ──────────────────────────────────────────────────

/** gauss_make_triangular: elimination with partial pivoting, in place, row
 *  major; `p` records the row swaps. False when A is singular. */
function gaussMakeTriangular(A: Float64Array, p: Int32Array, n: number): boolean {
  p[n - 1] = n - 1;
  for (let k = 0; k < n; ++k) {
    let m = k;
    for (let i = k + 1; i < n; ++i) if (Math.abs(A[k + n * i]) > Math.abs(A[k + n * m])) m = i;
    p[k] = m;
    const t1 = A[k + n * m];
    A[k + n * m] = A[k + n * k];
    A[k + n * k] = t1;
    if (t1 === 0) return false;
    for (let i = k + 1; i < n; ++i) A[k + n * i] /= -t1;
    if (k !== m) {
      for (let i = k + 1; i < n; ++i) {
        const t2 = A[i + n * m];
        A[i + n * m] = A[i + n * k];
        A[i + n * k] = t2;
      }
    }
    for (let j = k + 1; j < n; ++j) for (let i = k + 1; i < n; ++i) A[i + n * j] += A[k + j * n] * A[i + k * n];
  }
  return true;
}

/** gauss_solve_triangular: the back substitution, into `b`. */
function gaussSolveTriangular(A: Float64Array, p: Int32Array, b: Float64Array, n: number): void {
  for (let k = 0; k < n - 1; ++k) {
    const m = p[k];
    const t = b[m];
    b[m] = b[k];
    b[k] = t;
    for (let i = k + 1; i < n; ++i) b[i] += A[k + n * i] * t;
  }
  for (let k = n - 1; k > 0; --k) {
    b[k] /= A[k + n * k];
    const t = b[k];
    for (let i = 0; i < k; ++i) b[i] -= A[k + n * i] * t;
  }
  b[0] /= A[0];
}

function gaussSolve(A: Float64Array, b: Float64Array, n: number): boolean {
  const p = new Int32Array(n);
  if (!gaussMakeTriangular(A, p, n)) return false;
  gaussSolveTriangular(A, p, b, n);
  return true;
}

// ── commit_params ───────────────────────────────────────────────────────────

/** The spline as process() reads it: the sources, and per channel (L, a, b)
 *  count + 4 float coefficients, the patches' radial weights, then the
 *  constant and the L, a and b terms of the affine part. */
export interface Solution {
  count: number;
  sources: readonly Vec3[];
  coeff: readonly [Float32Array, Float32Array, Float32Array];
}

/** The solution with the exposure scales around the spline: XYZ
 *  is multiplied by scaleIn on the way in and by scaleOut on the way out.
 *  Both are 1 in Lab. */
export interface SceneSolution extends Solution {
  scaleIn: number;
  scaleOut: number;
}

const f3 = (v: Vec3): Vec3 => [f(v[0]), f(v[1]), f(v[2])];

/** libre-dt-lab's _safe_ratio, the single patch's target / source: the
 *  denominator held 1e-6 from zero, its sign kept, so a source on zero in
 *  some channel can't give Inf or NaN. */
const SAFE_RATIO_EPS = f(1e-6);
const safeRatio = (num: number, den: number): number => {
  const d = Math.abs(den) > SAFE_RATIO_EPS ? den : den < 0 || Object.is(den, -0) ? -SAFE_RATIO_EPS : SAFE_RATIO_EPS;
  return f(num / d);
};

/** The solve itself, commit_params from the patch coordinates on: `src` and
 *  `tgt` are floats, in the space the spline is solved in. */
function solveSpline(src: readonly Vec3[], tgt: readonly Vec3[], smoothness: number): Solution {
  const N = src.length;
  const N4 = N + 4;
  const sL = src.map((v) => v[0]);
  const sa = src.map((v) => v[1]);
  const sb = src.map((v) => v[2]);
  const tL = tgt.map((v) => v[0]);
  const ta = tgt.map((v) => v[1]);
  const tb = tgt.map((v) => v[2]);
  const cL = new Float32Array(N4);
  const ca = new Float32Array(N4);
  const cb = new Float32Array(N4);
  // The identity, which stands for N ≤ 4 and a singular system.
  cL[N + 1] = 1;
  ca[N + 2] = 1;
  cb[N + 3] = 1;

  const solveInto = (rows: number[][], rhs: number[], store: (b: Float64Array) => void): boolean => {
    const A = Float64Array.from(rows.flat());
    const b = Float64Array.from(rhs);
    if (!gaussSolve(A, b, rhs.length)) return false;
    store(b);
    return true;
  };

  switch (N) {
    case 0:
      break;
    case 1:
      // a constant factor per channel
      cL[N + 1] = safeRatio(tL[0], sL[0]);
      ca[N + 2] = safeRatio(ta[0], sa[0]);
      cb[N + 3] = safeRatio(tb[0], sb[0]);
      break;
    case 2: {
      // a constant and the channel itself; a singular channel leaves the
      // channels after it at the identity, as darktable's `break` does
      const done =
        solveInto([[1, sL[0]], [1, sL[1]]], [tL[0], tL[1]], (b) => {
          cL[N] = b[0];
          cL[N + 1] = b[1];
        }) &&
        solveInto([[1, sa[0]], [1, sa[1]]], [ta[0], ta[1]], (b) => {
          ca[N] = b[0];
          ca[N + 2] = b[1];
        }) &&
        solveInto([[1, sb[0]], [1, sb[1]]], [tb[0], tb[1]], (b) => {
          cb[N] = b[0];
          cb[N + 3] = b[1];
        });
      void done;
      break;
    }
    case 3: {
      // a constant, the channel itself and the other two at one weight
      const done =
        solveInto(
          [0, 1, 2].map((k) => [1, sL[k], f(sa[k] + sb[k])]),
          [tL[0], tL[1], tL[2]],
          (b) => {
            cL[N] = b[0];
            cL[N + 1] = b[1];
            cL[N + 2] = b[2];
            cL[N + 3] = b[2];
          },
        ) &&
        solveInto(
          [0, 1, 2].map((k) => [1, sa[k], f(sL[k] + sb[k])]),
          [ta[0], ta[1], ta[2]],
          (b) => {
            ca[N] = b[0];
            ca[N + 1] = b[2];
            ca[N + 2] = b[1];
            ca[N + 3] = b[2];
          },
        ) &&
        solveInto(
          [0, 1, 2].map((k) => [1, sb[k], f(sL[k] + sa[k])]),
          [tb[0], tb[1], tb[2]],
          (b) => {
            cb[N] = b[0];
            cb[N + 1] = b[2];
            cb[N + 2] = b[2];
            cb[N + 3] = b[1];
          },
        );
      void done;
      break;
    }
    case 4: {
      // a constant and all three channels
      const A = Float64Array.from([0, 1, 2, 3].flatMap((k) => [1, sL[k], sa[k], sb[k]]));
      const piv = new Int32Array(4);
      if (!gaussMakeTriangular(A, piv, 4)) break;
      for (const [t, c] of [
        [tL, cL],
        [ta, ca],
        [tb, cb],
      ] as const) {
        const b = Float64Array.from(t);
        gaussSolveTriangular(A, piv, b, 4);
        for (let i = 0; i < 4; i++) c[N + i] = b[i];
      }
      break;
    }
    default: {
      const A = new Float64Array(N4 * N4);
      for (let j = 0; j < N; ++j) for (let i = j; i < N; ++i) A[j * N4 + i] = A[i * N4 + j] = kernel(src[i], src[j]);
      for (let i = 0; i < N; ++i) {
        A[i * N4 + N] = A[N * N4 + i] = 1;
        A[i * N4 + N + 1] = A[(N + 1) * N4 + i] = sL[i];
        A[i * N4 + N + 2] = A[(N + 2) * N4 + i] = sa[i];
        A[i * N4 + N + 3] = A[(N + 3) * N4 + i] = sb[i];
      }
      // libre-dt-lab's ridge: λ, a share of the mean off-diagonal radial
      // term, added down the radial block's diagonal, which turns the exact
      // interpolation into an approximating spline. The identity survives it.
      if (smoothness > 0 && N > 1) {
        let rsum = 0;
        for (let i = 0; i < N; ++i) for (let j = 0; j < N; ++j) if (i !== j) rsum += Math.abs(A[i * N4 + j]);
        const lambda = f(smoothness * f(rsum / (N * (N - 1))));
        for (let i = 0; i < N; ++i) A[i * N4 + i] += lambda;
      }
      const piv = new Int32Array(N4);
      if (!gaussMakeTriangular(A, piv, N4)) break;
      for (const [t, c] of [
        [tL, cL],
        [ta, ca],
        [tb, cb],
      ] as const) {
        const b = new Float64Array(N4);
        for (let i = 0; i < N; ++i) b[i] = t[i];
        gaussSolveTriangular(A, piv, b, N4);
        for (let i = 0; i < N4; ++i) c[i] = b[i];
      }
    }
  }
  return { count: N, sources: src, coeff: [cL, ca, cb] };
}

/** The raw XYZ a chart measurement kept for each patch (cached_measured_XYZ),
 *  in patch order. While its calibration is pending, XYZ solves from it
 *  rather than from the Lab worked out of it: on the source side, or on the
 *  target side when the measurement is the target (a look). */
export interface MeasuredXyz {
  xyz: readonly Vec3[];
  asTarget: boolean;
}

/** FLT_MAX: the anchor search's floor. */
const FLT_MAX = 3.4028234663852886e38;
const MIDDLE_GREY = f(0.18);
const SCALE_FLOOR = f(1e-6);

/** libre-dt-lab's commit_params, case for case. In XYZ each
 *  patch's Lab goes to XYZ (or the measured XYZ is taken), the anchor's Y on
 *  the source side sets ws and on the target side wt, and source and target,
 *  divided by them, go back to Lab for the solve. The anchor is picked on
 *  the source, which the target sliders never move. */
export function solve(p: Params, measured?: MeasuredXyz): SceneSolution {
  const patches = p.patches.slice(0, MAX_PATCHES);
  const N = patches.length;
  let src = patches.map((k) => f3(k.source));
  let tgt = patches.map((k) => f3(k.target));
  let scaleIn = 1;
  let scaleOut = 1;
  if (p.colourSpace === "xyz") {
    const cached = measured && measured.xyz.length >= N ? measured : null;
    const sXyz = src.map((lab, k) => (cached && !cached.asTarget ? f3(cached.xyz[k]) : xyzFromLab(lab)));
    const tXyz = tgt.map((lab, k) => (cached && cached.asTarget ? f3(cached.xyz[k]) : xyzFromLab(lab)));
    let ws = 1;
    let wt = 1;
    if (p.anchor !== "none" && N > 0) {
      let best = 0;
      let bestScore = -FLT_MAX;
      for (let k = 0; k < N; k++) {
        const Y = sXyz[k][1];
        const score = p.anchor === "grey" ? -Math.abs(f(Y - MIDDLE_GREY)) : Y;
        if (score > bestScore) {
          bestScore = score;
          best = k;
        }
      }
      ws = sXyz[best][1];
      wt = tXyz[best][1];
    }
    if (ws <= SCALE_FLOOR) ws = 1;
    if (wt <= SCALE_FLOOR) wt = 1;
    scaleIn = f(1 / ws);
    scaleOut = ws;
    src = sXyz.map((v) => labFromXyz([f(v[0] / ws), f(v[1] / ws), f(v[2] / ws)]));
    tgt = tXyz.map((v) => labFromXyz([f(v[0] / wt), f(v[1] / wt), f(v[2] / wt)]));
  }
  return { ...solveSpline(src, tgt, f(p.smoothness)), scaleIn, scaleOut };
}

/** A pending chart calibration: each patch's measured Lab and the chart's
 *  reference for it, in chart order. */
export interface PreviewMeasurement {
  measuredLab: readonly Vec3[];
  referenceLab: readonly Vec3[];
  /** Measure a look: the chart is the source and the measurement the
   *  target, rather than the other way round. */
  asTarget: boolean;
  /** Keep each source's lightness on its target, so only the colours move. */
  coloursOnly: boolean;
}

/** commit_params' effective patch set while a calibration is pending: the
 *  measured patches in place of the edit's, the rest of the params kept. */
export function previewParams(p: Params, m: PreviewMeasurement): Params {
  const n = Math.min(MAX_PATCHES, m.referenceLab.length, m.measuredLab.length);
  return {
    ...p,
    patches: Array.from({ length: n }, (_, k): Patch => {
      const source = m.asTarget ? m.referenceLab[k] : m.measuredLab[k];
      const target = m.asTarget ? m.measuredLab[k] : m.referenceLab[k];
      return { source, target: m.coloursOnly ? [source[0], target[1], target[2]] : target };
    }),
  };
}

// ── process ─────────────────────────────────────────────────────────────────

/** process() on one Lab pixel: the affine part, then each patch's radial
 *  term, summed in float in upstream's order. */
export function mapLab(s: Solution, lab: Vec3): Vec3 {
  const N = s.count;
  const [cL, ca, cb] = s.coeff;
  const x: Vec3 = [f(lab[0]), f(lab[1]), f(lab[2])];
  const poly = (c: Float32Array) => f(f(f(c[N + 1] * x[0]) + f(c[N + 2] * x[1])) + f(c[N + 3] * x[2]));
  let L = f(cL[N] + poly(cL));
  let a = f(ca[N] + poly(ca));
  let b = f(cb[N] + poly(cb));
  for (let p = 0; p < N; p++) {
    const phi = kernel(x, s.sources[p]);
    L = f(L + f(cL[p] * phi));
    a = f(a + f(ca[p] * phi));
    b = f(b + f(cb[p] * phi));
  }
  return [L, a, b];
}

// ── transfer functions (the host shader's srgbToLinear / linearToSrgb) ───────

export function srgbToLinear(v: number): number {
  return v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** srgbToLinear on |v| with the sign put back and no ceiling: the host's
 *  curve on [0, 1], and display values past white or below black keep their
 *  meaning. */
export function decodePerceptual(v: number): number {
  return Math.sign(v) * srgbToLinear(Math.abs(v));
}

/** linearToSrgb's curve on |v| with the sign put back and no ceiling. */
export function encodePerceptual(v: number): number {
  const a = Math.abs(v);
  return Math.sign(v) * (a < 0.0031308 ? a * 12.92 : 1.055 * Math.pow(a, 1 / 2.4) - 0.055);
}

// ── Lab, D50 (colorspaces_inline_conversions.h) ──────────────────────────────

/** darktable's `d50`. */
export const D50_WHITE: Vec3 = [0.9642, 1.0, 0.8249];

/** `sRGB_to_xyz_transposed` read row-major: linear Rec.709 → XYZ D50. */
export const SRGB_TO_XYZ_D50: readonly number[] = [
  0.4360747, 0.3850649, 0.1430804,
  0.2225045, 0.7168786, 0.0606169,
  0.0139322, 0.0971045, 0.7141733,
];

function invert3(m: readonly number[]): number[] {
  const [a, b, c, d, e, g, h, i, j] = m;
  const A = e * j - g * i;
  const B = -(d * j - g * h);
  const C = d * i - e * h;
  const det = a * A + b * B + c * C;
  return [
    A / det, -(b * j - c * i) / det, (b * g - c * e) / det,
    B / det, (a * j - c * h) / det, -(a * g - c * d) / det,
    C / det, -(a * i - b * h) / det, (a * e - b * d) / det,
  ];
}

/** XYZ D50 → linear Rec.709: the exact inverse of SRGB_TO_XYZ_D50, so the
 *  round trip is exact rather than a second rounded table. */
export const XYZ_D50_TO_SRGB: readonly number[] = invert3(SRGB_TO_XYZ_D50);

export const LAB_EPSILON = 216 / 24389;
export const LAB_KAPPA = 24389 / 27;
/** lab_f_inv's threshold: cbrt(epsilon), darktable's 0.20689655172413796f. */
export const LAB_CBRT_EPSILON = Math.cbrt(LAB_EPSILON);

function mul3(m: readonly number[], v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

const labFInv = (v: number): number => (v > LAB_CBRT_EPSILON ? v * v * v : (116 * v - 16) / LAB_KAPPA);

export function linearSrgbFromLab([L, a, b]: Vec3): Vec3 {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;
  return mul3(XYZ_D50_TO_SRGB, [labFInv(fx) * D50_WHITE[0], labFInv(fy) * D50_WHITE[1], labFInv(fz) * D50_WHITE[2]]);
}

/** Lab → display-encoded sRGB, signed and unclipped. */
export function displayFromLab(lab: Vec3): Vec3 {
  const rgb = linearSrgbFromLab(lab);
  return [encodePerceptual(rgb[0]), encodePerceptual(rgb[1]), encodePerceptual(rgb[2])];
}

// ── Lab and XYZ in float, and the work profile ──────────────────────────────

/** dt_XYZ_to_Lab and dt_Lab_to_XYZ's constants, as the floats C folds them
 *  to. */
export const LAB_FLOAT = Object.freeze({
  epsilon: f(216 / 24389),
  kappa: f(24389 / 27),
  /** lab_f_inv's threshold, cbrtf(epsilon) as darktable writes it. */
  cbrtEpsilon: f(0.20689655172413796),
  white: Object.freeze([f(0.9642), 1, f(0.8249)] as const),
  whiteInverse: Object.freeze([f(1 / f(0.9642)), 1, f(1 / f(0.8249))] as const),
  /** dt_Lab_to_XYZ's scales for a, L and b: 1/500, 1/116 and -1/200. */
  a: f(1 / 500),
  L: f(1 / 116),
  b: f(-1 / 200),
});
const LF = LAB_FLOAT;

/** cbrtf, as a correctly rounded float. */
const cbrtf = (x: number): number => f(Math.cbrt(x));

const labFFloat = (x: number): number => (x > LF.epsilon ? cbrtf(x) : f(f(f(LF.kappa * x) + 16) / 116));
const labFInvFloat = (x: number): number => (x > LF.cbrtEpsilon ? f(f(x * x) * x) : f(f(f(116 * x) - 16) / LF.kappa));

/** dt_XYZ_to_Lab, D50, in float. */
export function labFromXyz(xyz: Vec3): Vec3 {
  const fx = labFFloat(f(xyz[0] * LF.whiteInverse[0]));
  const fy = labFFloat(f(xyz[1]));
  const fz = labFFloat(f(xyz[2] * LF.whiteInverse[2]));
  return [f(f(116 * fy) - 16), f(500 * f(fx - fy)), f(-200 * f(fz - fy))];
}

/** dt_Lab_to_XYZ, D50, in float. */
export function xyzFromLab(lab: Vec3): Vec3 {
  const sa = f(f(lab[1] + 0) * LF.a);
  const sL = f(f(lab[0] + 16) * LF.L);
  const sb = f(f(lab[2] + 0) * LF.b);
  return [f(LF.white[0] * labFInvFloat(f(sa + sL))), labFInvFloat(f(sL + f(sL * 0))), f(LF.white[2] * labFInvFloat(f(sb + sL)))];
}

/** The work profile, row-major: linear Rec.709 to XYZ D50 (SRGB_TO_XYZ_D50)
 *  and back by its exact inverse, as the floats the shader holds. */
export const XYZ_FROM_RGB: Float32Array = Float32Array.from(SRGB_TO_XYZ_D50);
export const RGB_FROM_XYZ: Float32Array = Float32Array.from(XYZ_D50_TO_SRGB);

/** A row-major 3×3 on a vector, each row summed left to right in float. */
function mul3Float(m: Float32Array, v: Vec3): Vec3 {
  const row = (r: number) => f(f(f(m[3 * r] * v[0]) + f(m[3 * r + 1] * v[1])) + f(m[3 * r + 2] * v[2]));
  return [row(0), row(1), row(2)];
}

/** process() on one linear Rec.709 pixel: to XYZ, times scaleIn, to Lab,
 *  the spline, back to XYZ, times scaleOut, and to RGB. Alpha is the
 *  caller's: process() keeps it. */
export function mapScene(s: SceneSolution, rgb: Vec3): Vec3 {
  const xyz = mul3Float(XYZ_FROM_RGB, f3(rgb));
  const lab = labFromXyz([f(xyz[0] * s.scaleIn), f(xyz[1] * s.scaleIn), f(xyz[2] * s.scaleIn)]);
  const out = xyzFromLab(mapLab(s, lab));
  return mul3Float(RGB_FROM_XYZ, [f(out[0] * s.scaleOut), f(out[1] * s.scaleOut), f(out[2] * s.scaleOut)]);
}

/** The whole per-pixel path. Idle params return the pixel as it
 *  came, as the stage left out of the program does. */
export function processScenePixel(p: Params, rgb: Vec3, measured?: MeasuredXyz): Vec3 {
  if (isIdle(p)) return rgb;
  return mapScene(solve(p, measured), rgb);
}
