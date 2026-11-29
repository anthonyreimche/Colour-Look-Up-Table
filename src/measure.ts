// Reading a colour chart out of a rendered frame: the mean colour inside every
// patch, as darktable's colour look up table module measures it
// (`_extract_patches` in src/iop/colorchecker.c), and the outlines the overlay
// draws over the photo.
//
// The frame is linear Rec.709 (the extension's working space), as upstream's
// module input is scene-linear in its work profile. Float operations are
// rounded with Math.fround so the means agree with the C bit for bit.

import type { Chart } from "./charts";
import { deltaE2000 } from "./deltae";
import { applyHomography, applyHomographyScaling, getHomography, type Homography, type Point } from "./homography";
import { SRGB_TO_XYZ_D50, type Vec3 } from "./model";

const f = Math.fround;

/** A rendered view: RGBA floats, top row first. */
export interface Frame {
  readonly data: Float32Array;
  readonly width: number;
  readonly height: number;
}

/** Four corners: top left, top right, bottom right, bottom left. */
export type Quad = readonly [Point, Point, Point, Point];

/** The chart's own square, which the box is mapped from. */
export const IDEAL_BOX: Quad = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

/** The box a fresh chart starts with: the view, 10 px in from each side (`_init_bounding_box`). */
export function defaultBox(width: number, height: number): Quad {
  const inset = 10;
  const x1 = inset;
  const y1 = inset;
  const x2 = f(width - inset);
  const y2 = f(height - inset);
  return [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ];
}

export interface BoxHomographies {
  /** The chart square to the image: where a chart position lands. */
  readonly forward: Homography;
  /** The image to the chart square: which chart position a pixel is. */
  readonly inverse: Homography;
}

/** Both mappings for a box, or null when its corners cannot define one (three in a line, two on top of each other). */
export function boxHomographies(box: Quad): BoxHomographies | null {
  const forward = getHomography(IDEAL_BOX, box);
  const inverse = getHomography(box, IDEAL_BOX);
  return forward && inverse ? { forward, inverse } : null;
}

export interface PatchMeasure {
  /** Mean linear Rec.709 of the pixels inside the patch; zero when none were. */
  readonly rgb: Vec3;
  /** That mean as XYZ D50. */
  readonly xyz: Vec3;
  /** That mean as Lab D50 (what the spline's source colours are). */
  readonly lab: Vec3;
  /** CIEDE2000 between the chart's reference Lab and the measured one. */
  readonly deltaE: number;
  /** How many pixels went into the mean. */
  readonly count: number;
}

// The matrix of upstream's work profile, as floats.
const MATRIX_IN = SRGB_TO_XYZ_D50.map(f);

// dt_XYZ_to_Lab's constants (colorspaces_inline_conversions.h).
const D50_INV: Vec3 = [f(1 / f(0.9642)), 1, f(1 / f(0.8249))];
const LAB_EPSILON = f(216 / 24389);
const LAB_KAPPA = f(24389 / 27);

/** dt_XYZ_to_Lab, in float. */
function xyzToLab(xyz: Vec3): Vec3 {
  const g = xyz.map((v, i) => {
    const x = f(v * D50_INV[i]);
    return x > LAB_EPSILON ? f(Math.cbrt(x)) : f(f(f(LAB_KAPPA * x) + 16) / 116);
  });
  return [f(f(116 * f(g[1] - 0)) - 16), f(f(500 * f(g[0] - g[1])) - 0), f(f(-200 * f(g[2] - g[1])) - 0)];
}

/** `scalar_product`: three products accumulated in order, each rounded. */
function dot3(row: number, v: Vec3): number {
  let acc = 0;
  for (let c = 0; c < 3; c++) acc = f(acc + f(v[c] * MATRIX_IN[row * 3 + c]));
  return acc;
}

/** The half-sizes of a patch in chart units: the patch radius along x and along y, scaled by the safety margin. */
function patchRadii(chart: Chart, safety: number): { rx: number; ry: number } {
  const rx = f(f(chart.radius * f(Math.sqrt(1 + chart.ratio * chart.ratio))) * f(safety));
  return { rx, ry: f(rx / chart.ratio) };
}

/**
 * C converts a negative float to `size_t` by wrapping it to a huge number.
 * A corner left of or above the frame therefore never lowers a minimum, and
 * raises a maximum to the far edge once clamped. Infinity reproduces both.
 */
const asSize = (v: number): number => (v >= 0 ? v : Infinity);

/**
 * The mean colour of every patch of `chart` in `frame`, with the box (four
 * corners in frame pixels) placing the chart. A pixel counts when its centre,
 * taken back through the inverse homography, lies within the patch's radius
 * times `safety` of the patch centre. Upstream's loops stop one short of the
 * bounding box's far edge, and so do these.
 *
 * Null when the box is degenerate.
 */
export function extractPatches(frame: Frame, box: Quad, chart: Chart, safety: number): PatchMeasure[] | null {
  const maps = boxHomographies(box);
  if (!maps) return null;
  const { width, height, data } = frame;
  const { rx, ry } = patchRadii(chart, safety);

  return chart.values.map((patch) => {
    const cx = patch.x;
    const cy = patch.y;
    const corners: Point[] = [
      { x: f(cx - rx), y: f(cy - ry) },
      { x: f(cx + rx), y: f(cy - ry) },
      { x: f(cx + rx), y: f(cy + ry) },
      { x: f(cx - rx), y: f(cy + ry) },
    ];

    let xMin = width - 1;
    let xMax = 0;
    let yMin = height - 1;
    let yMax = 0;
    for (const corner of corners) {
      const p = applyHomography(corner, maps.forward);
      xMin = Math.min(xMin, asSize(Math.floor(p.x)));
      xMax = Math.max(xMax, asSize(Math.ceil(p.x)));
      yMin = Math.min(yMin, asSize(Math.floor(p.y)));
      yMax = Math.max(yMax, asSize(Math.ceil(p.y)));
    }
    xMin = Math.min(xMin, width - 1);
    xMax = Math.min(xMax, width - 1);
    yMin = Math.min(yMin, height - 1);
    yMax = Math.min(yMax, height - 1);

    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let j = yMin; j < yMax; j++) {
      for (let i = xMin; i < xMax; i++) {
        const q = applyHomography({ x: f(i + 0.5), y: f(j + 0.5) }, maps.inverse);
        const dx = f(q.x - cx);
        const dy = f(q.y - cy);
        if (dx < rx && dx > -rx && dy < ry && dy > -ry) {
          const o = (j * width + i) * 4;
          r = f(r + data[o]);
          g = f(g + data[o + 1]);
          b = f(b + data[o + 2]);
          count++;
        }
      }
    }

    let rgb: Vec3 = [0, 0, 0];
    let xyz: Vec3 = [0, 0, 0];
    let lab: Vec3 = [0, 0, 0];
    if (count > 0) {
      const n = f(count);
      rgb = [f(r / n), f(g / n), f(b / n)];
      xyz = [dot3(0, rgb), dot3(1, rgb), dot3(2, rgb)];
      lab = xyzToLab(xyz);
    }
    return { rgb, xyz, lab, deltaE: deltaE2000(patch.lab, lab), count };
  });
}

export interface PatchOutline {
  /** The patch's four corners in image pixels, in the order top left, top right, bottom right, bottom left. */
  readonly corners: Quad;
  readonly centre: Point;
  /** Radius of the dot showing the reference colour: a quarter of the patch's mean size, scaled by the local magnification. */
  readonly dotRadius: number;
}

/** Where the overlay draws each patch, under the homography from chart square to image. */
export function patchOutlines(chart: Chart, homography: Homography, safety: number): PatchOutline[] {
  const { rx, ry } = patchRadii(chart, safety);
  return chart.values.map((patch) => {
    const centre = { x: patch.x, y: patch.y };
    const [a, b, c, d]: Quad = [
      { x: f(centre.x - rx), y: f(centre.y - ry) },
      { x: f(centre.x + rx), y: f(centre.y - ry) },
      { x: f(centre.x + rx), y: f(centre.y + ry) },
      { x: f(centre.x - rx), y: f(centre.y + ry) },
    ];
    const corners: Quad = [
      applyHomography(a, homography),
      applyHomography(b, homography),
      applyHomography(c, homography),
      applyHomography(d, homography),
    ];
    const scaling = f(Math.sqrt(applyHomographyScaling(centre, homography)));
    // A double, as in the C: 0.25 * (rx + ry) * scaling, the sum alone in float.
    return {
      corners,
      centre: applyHomography(centre, homography),
      dotRadius: 0.25 * f(rx + ry) * scaling,
    };
  });
}
