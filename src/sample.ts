// Reading the colour the stage receives, as upstream's picker and
// chart measurement read the module's own input. Where the host offers the
// stage-input capture point (Safelight 3.2.9) the frame stops right ahead of
// the stage. Older hosts draw an unknown point as their sRGB output, so they
// are asked for the scene the display transform receives, with this stage
// off: the same colour while the tools after it in the pipeline are at rest.

import { XYZ_FROM_RGB, decodePerceptual, labFromXyz, type Vec3 } from "./model";
import { api } from "./rt";
import type { CanvasPoint, FloatFrame, LiveFloatCaptureOptions, StageSpace } from "./safelight";
import { SCENE_STAGE_ID, sceneKey } from "./scene-params";

export const LINEAR_REC709: StageSpace = { encoding: "linear", primaries: "rec709" };
/** The space a full-size frame is read in without a second frame on the GPU. */
export const PERCEPTUAL_REC709: StageSpace = { encoding: "perceptual", primaries: "rec709" };

export function stageInputOptions(): LiveFloatCaptureOptions {
  return api.develop.capturePoints?.includes("stage-input")
    ? { point: "stage-input", stage: SCENE_STAGE_ID }
    : { point: "scene", paramBag: { [sceneKey("active")]: 0 } };
}

export function captureStageInput(options: LiveFloatCaptureOptions): Promise<FloatFrame | null> {
  const dev = api.stores.useDevelopStore.getState();
  return api.develop.captureFloatFrame(dev.params, { ...stageInputOptions(), ...options });
}

/** The picker's patch: the 5×5 pixels around the press, as the colour
 *  field's eyedropper takes them. */
const PICK_PATCH = 5;

/** The mean linear colour of the pick patch around `point` in a full-size
 *  perceptual frame, whose pixels are the canvas's; null off the frame. */
export function pickPatchMean(frame: FloatFrame, point: CanvasPoint): Vec3 | null {
  const { data, width, height } = frame;
  const px = Math.floor(point.x);
  const py = Math.floor(point.y);
  if (px < 0 || py < 0 || px >= width || py >= height) return null;
  const half = PICK_PATCH >> 1;
  const sum = [0, 0, 0];
  let n = 0;
  for (let y = Math.max(0, py - half); y <= Math.min(height - 1, py + half); y++) {
    for (let x = Math.max(0, px - half); x <= Math.min(width - 1, px + half); x++) {
      const i = 4 * (y * width + x);
      for (let c = 0; c < 3; c++) sum[c] += decodePerceptual(data[i + c]);
      n++;
    }
  }
  return [sum[0] / n, sum[1] / n, sum[2] / n];
}

/** _picked_to_lab: linear Rec.709 through the stage's matrix to XYZ D50,
 *  then Lab. */
export function labFromLinear(rgb: Vec3): Vec3 {
  const f = Math.fround;
  const m = XYZ_FROM_RGB;
  const row = (r: number) => f(f(f(m[3 * r] * f(rgb[0])) + f(m[3 * r + 1] * f(rgb[1]))) + f(m[3 * r + 2] * f(rgb[2])));
  return labFromXyz([row(0), row(1), row(2)]);
}
