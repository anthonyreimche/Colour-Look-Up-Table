// The param-bag contract: libre-dt-lab's colorchecker params under the
// scene-referred stage's qualified keys. The uniforms are what the shader
// sums, packed tight because every stage in the develop program shares one
// uniform budget (224 vec4 rows at WebGL 2's minimum) and each mask that uses
// the stage adds a copy.
//
// Each patch takes six floats, back to back: its source in the space the
// spline is solved in (its Lab, normalised to the exposure anchor in XYZ),
// then its radial weights for L, a and b, two patches to three vec4 rows.
// Safelight caps an extension's uniform array at 64 elements, so the patches
// are split in two arrays: `spline` holds the first 24 (36 rows), the
// ColorChecker's whole chart, and `splineHigh` the other 25 (39 rows, the
// last pair's second patch zero-weighted). `affine` is a row per output
// channel, the constant then the L, a and b terms; `scale` is (scaleIn,
// scaleOut, 0, 0), 1 and 1 in Lab. `count` is how many patches are in use,
// and `active` is 0 while every target sits on its source, which lets the
// renderer leave the stage out. Solving per pixel would mean a 53×53 system
// per draw, so the shader only sums.
//
// The panel's params ride beside them as data keys (Safelight 3.2.8), which
// the shader never reads: `source` and `target`, three floats a patch, Lab;
// `colourSpace` 0 Lab, 1 XYZ; `anchor` 0 the white patch, 1 middle grey,
// 2 none; `smoothness` 0 to 1.
//
// The solution is never read back; every writer goes through sceneBagPatch,
// so presets, copy and paste and masks carry a solution that matches the
// params beside it. A bag that doesn't hold a whole, finite set of params
// reads as the defaults.

import {
  DEFAULT_PARAMS,
  MAX_PATCHES,
  isIdle,
  solve,
  type Anchor,
  type ColourSpace,
  type MeasuredXyz,
  type Params,
  type Patch,
  type Solution,
  type Vec3,
} from "./model";

export const EXT_ID = "colour-look-up-table";
export const SCENE_STAGE_ID = `${EXT_ID}.scene`;

/** The keys the shader reads. */
export const SCENE_UNIFORM_KEYS = ["active", "count", "spline", "splineHigh", "affine", "scale"] as const;
/** The keys only the panel reads. */
export const SCENE_DATA_KEYS = ["source", "target", "colourSpace", "anchor", "smoothness"] as const;
/** Every key the stage writes. */
export const SCENE_KEYS = [...SCENE_UNIFORM_KEYS, ...SCENE_DATA_KEYS] as const;
export type SceneKey = (typeof SCENE_KEYS)[number];

export const sceneKey = (key: SceneKey): string => `${SCENE_STAGE_ID}.${key}`;

export type BagValue = number | number[];

/** Floats a patch takes in the spline arrays: source L, a, b, weight L, a, b. */
export const SPLINE_STRIDE = 6;
/** The patches `spline` holds; the rest are in `splineHigh`. Even, so no
 *  pair of patches straddles the two. */
export const SPLINE_SPLIT = 24;
/** `spline`'s vec4 rows: two patches in three rows. */
export const SPLINE_ROWS = (3 * SPLINE_SPLIT) / 2;
/** `splineHigh`'s vec4 rows, padded to whole pairs. */
export const SPLINE_HIGH_ROWS = 3 * Math.ceil((MAX_PATCHES - SPLINE_SPLIT) / 2);
/** `affine`'s rows: one per output channel. */
export const AFFINE_ROWS = 3;
/** The affine part's terms: constant, L, a, b. */
const AFFINE_TERMS = 4;

/** The bag's codes, upstream's enum values: the index is the code. */
export const COLOUR_SPACES: readonly ColourSpace[] = ["lab", "xyz"];
export const ANCHORS: readonly Anchor[] = ["white", "grey", "none"];
/** What the panel's Selects and History call each code, in the codes' order. */
export const COLOUR_SPACE_LABELS: readonly string[] = ["CIE Lab", "CIE XYZ"];
export const patchCountText = (n: number): string => `${n} patch${n === 1 ? "" : "es"}`;
export const ANCHOR_LABELS: readonly string[] = ["White patch", "Middle grey", "None"];

/** One channel of commit_params' identity: nothing radial, the channel
 *  itself in the affine part. */
function identityChannel(count: number, channel: number): Float32Array {
  const c = new Float32Array(count + AFFINE_TERMS);
  c[count + 1 + channel] = 1;
  return c;
}

/** The solution with any channel that isn't finite put back to the
 *  identity, so the shader never sums a NaN into the photo. */
export function safeSolution<S extends Solution>(s: S): S {
  const finite = s.coeff.map((c) => c.every(Number.isFinite));
  if (finite.every(Boolean)) return s;
  const [L, a, b] = s.coeff.map((c, ch) => (finite[ch] ? c : identityChannel(s.count, ch)));
  return { ...s, coeff: [L, a, b] };
}

export const pad = (values: number[], rows: number): number[] => [...values, ...new Array<number>(4 * rows - values.length).fill(0)];

export const isNumberArray = (v: unknown, length: number): v is number[] =>
  Array.isArray(v) && v.length === length && v.every((x) => typeof x === "number" && Number.isFinite(x));

const flatPatches = (patches: readonly Patch[], side: "source" | "target"): number[] => patches.flatMap((k) => [...k[side]]);

/** `measured` is a pending calibration's raw XYZ (MeasuredXyz), for the
 *  view's preview; an edit's bag never carries one. */
export function sceneBagPatch(p: Params, measured?: MeasuredXyz): Record<string, BagValue> {
  const patches = p.patches.slice(0, MAX_PATCHES);
  const params: Params = { ...p, patches };
  const s = safeSolution(solve(params, measured));
  const [cL, ca, cb] = s.coeff;
  const N = s.count;
  const spline = s.sources.flatMap((source, i) => [...source, cL[i], ca[i], cb[i]]);
  const split = SPLINE_STRIDE * SPLINE_SPLIT;
  return {
    [sceneKey("active")]: isIdle(params) ? 0 : 1,
    [sceneKey("count")]: N,
    [sceneKey("spline")]: pad(spline.slice(0, split), SPLINE_ROWS),
    [sceneKey("splineHigh")]: pad(spline.slice(split), SPLINE_HIGH_ROWS),
    [sceneKey("affine")]: [cL, ca, cb].flatMap((c) => [c[N], c[N + 1], c[N + 2], c[N + 3]]),
    [sceneKey("scale")]: [s.scaleIn, s.scaleOut, 0, 0],
    [sceneKey("source")]: flatPatches(patches, "source"),
    [sceneKey("target")]: flatPatches(patches, "target"),
    [sceneKey("colourSpace")]: COLOUR_SPACES.indexOf(p.colourSpace),
    [sceneKey("anchor")]: ANCHORS.indexOf(p.anchor),
    [sceneKey("smoothness")]: p.smoothness,
  };
}

const codeOf = <T>(v: unknown, values: readonly T[]): T | undefined =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v < values.length ? values[v] : undefined;

/** `bag` is the host's untyped per-photo bag (any extension writes to it). */
export function readSceneParams(bag: Readonly<Record<string, unknown>>): Params {
  const count = bag[sceneKey("count")];
  const source = bag[sceneKey("source")];
  const target = bag[sceneKey("target")];
  const colourSpace = codeOf(bag[sceneKey("colourSpace")], COLOUR_SPACES);
  const anchor = codeOf(bag[sceneKey("anchor")], ANCHORS);
  const smoothness = bag[sceneKey("smoothness")];
  if (
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < 0 ||
    count > MAX_PATCHES ||
    !isNumberArray(source, 3 * count) ||
    !isNumberArray(target, 3 * count) ||
    colourSpace === undefined ||
    anchor === undefined ||
    typeof smoothness !== "number" ||
    !(smoothness >= 0 && smoothness <= 1)
  )
    return DEFAULT_PARAMS;
  return {
    patches: Array.from({ length: count }, (_, k): Patch => {
      const i = 3 * k;
      return { source: [source[i], source[i + 1], source[i + 2]] as Vec3, target: [target[i], target[i + 1], target[i + 2]] as Vec3 };
    }),
    colourSpace,
    anchor,
    smoothness,
  };
}

export const sceneResetPatch = (): Record<string, BagValue> => sceneBagPatch(DEFAULT_PARAMS);
