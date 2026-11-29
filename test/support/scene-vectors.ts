// libre-dt-lab's solved spline and output for the scene-referred stage's
// reference cases and its presets (test/reference/scene-vectors.json,
// written by scene_ref.c), typed, with each case's params and measurement as
// the extension's. Read with JSON.parse rather than imported: the bundler's
// JSON import turns -0 into 0.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Anchor, ColourSpace, MeasuredXyz, Params, PreviewMeasurement, Vec3 } from "../../src/model";

interface SceneMeasurement {
  as_target: boolean;
  colors_only: boolean;
  xyz_valid: boolean;
  ref_Lab: number[];
  measured_Lab: number[];
  measured_XYZ: number[];
}

export interface SceneCase {
  name: string;
  /** The params version a preset was registered at, 2 or 4. */
  version?: number;
  num_patches: number;
  colorspace: number;
  anchor: number;
  smoothness: number;
  source_L: number[];
  source_a: number[];
  source_b: number[];
  target_L: number[];
  target_a: number[];
  target_b: number[];
  /** A pending calibration, as commit_params reads it off the GUI. */
  measurement: SceneMeasurement | null;
  solved_patches: number;
  /** The solved sources, in the space the spline is solved in. */
  source_Lab: number[];
  coeff_L: number[];
  coeff_a: number[];
  coeff_b: number[];
  scale_in: number;
  scale_out: number;
  /** Linear Rec.709 out for every input. */
  out: number[];
}

interface Vectors {
  matrix_in: number[];
  matrix_out: number[];
  /** RGBA, four floats a pixel. */
  inputs: number[];
  cases: SceneCase[];
  presets: SceneCase[];
}

const NON_FINITE: Record<string, number> = { NaN: Number.NaN, Infinity: Number.POSITIVE_INFINITY, "-Infinity": Number.NEGATIVE_INFINITY };

// Every number is a C float printed to 9 significant digits, which reads
// back as that float through Math.fround; one that isn't finite is printed as
// its name.
const vectors = JSON.parse(readFileSync(resolve(process.cwd(), "test/reference/scene-vectors.json"), "utf8"), (key, value: unknown) => {
  if (typeof value === "number") return Math.fround(value);
  if (typeof value === "string" && key !== "name" && value in NON_FINITE) return NON_FINITE[value];
  return value;
}) as Vectors;

export const sceneCases = vectors.cases;
export const scenePresets = vectors.presets;
export const sceneMatrixIn = vectors.matrix_in;
export const sceneMatrixOut = vectors.matrix_out;

export const sceneInputs: Vec3[] = Array.from({ length: vectors.inputs.length / 4 }, (_, i) => [
  vectors.inputs[4 * i],
  vectors.inputs[4 * i + 1],
  vectors.inputs[4 * i + 2],
]);

const COLOUR_SPACES: readonly ColourSpace[] = ["lab", "xyz"];
const ANCHORS: readonly Anchor[] = ["white", "grey", "none"];

const triples = (v: readonly number[], n: number): Vec3[] => Array.from({ length: n }, (_, k): Vec3 => [v[3 * k], v[3 * k + 1], v[3 * k + 2]]);

export function sceneParamsOf(c: SceneCase): Params {
  return {
    patches: Array.from({ length: Math.max(0, c.num_patches) }, (_, k) => ({
      source: [c.source_L[k], c.source_a[k], c.source_b[k]] as Vec3,
      target: [c.target_L[k], c.target_a[k], c.target_b[k]] as Vec3,
    })),
    colourSpace: COLOUR_SPACES[c.colorspace],
    anchor: ANCHORS[c.anchor],
    smoothness: c.smoothness,
  };
}

/** The pending calibration's measured and reference colours, as the panel
 *  holds them. */
export function previewOf(c: SceneCase): PreviewMeasurement | null {
  const m = c.measurement;
  if (!m) return null;
  const n = m.ref_Lab.length / 3;
  return { measuredLab: triples(m.measured_Lab, n), referenceLab: triples(m.ref_Lab, n), asTarget: m.as_target, coloursOnly: m.colors_only };
}

/** The raw XYZ the extraction kept, when commit_params may trust it. */
export function measuredXyzOf(c: SceneCase): MeasuredXyz | undefined {
  const m = c.measurement;
  if (!m || !m.xyz_valid) return undefined;
  return { xyz: triples(m.measured_XYZ, m.measured_XYZ.length / 3), asTarget: m.as_target };
}

export function sceneOutAt(c: SceneCase, i: number): Vec3 {
  return [c.out[3 * i], c.out[3 * i + 1], c.out[3 * i + 2]];
}
