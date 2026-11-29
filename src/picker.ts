// The colour picker on the patch selector: darktable's point picker. While it
// is on it holds the canvas's pick-drag tool, so core routes a press on the
// image to it, keeps Ctrl/⌘/Space for pan and zoom, lets go on Esc or when
// another picker or a canvas tool takes over. A press reads the module's own
// input, as upstream's picker does, takes the colour to Lab, and selects the
// patch whose source is nearest (color_picker_apply). The picked colour stays
// for Shift+click on the grid, which puts it on a patch. The picker stays on
// until its button is pressed again or Esc, as darktable's does.
//
// The press reads the stage's scene-linear input (sample.ts): a full-size
// frame, whose pixels are the canvas's, averaged over 5×5 in linear light.

import type { Vec3 } from "./model";
import { nearestPatch } from "./patches";
import { api } from "./rt";
import type { CanvasPoint, PickDragTool } from "./safelight";
import { PERCEPTUAL_REC709, captureStageInput, labFromLinear, pickPatchMean } from "./sample";
import { readSceneParams } from "./scene-params";
import { store } from "./store";

async function pickScene(point: CanvasPoint): Promise<Vec3 | null> {
  const frame = await captureStageInput({ maxEdge: Infinity, space: PERCEPTUAL_REC709 });
  const rgb = frame ? pickPatchMean(frame, point) : null;
  return rgb ? labFromLinear(rgb) : null;
}

export async function pickAt(point: CanvasPoint): Promise<void> {
  try {
    const start = api.stores.useDevelopStore.getState();
    const lab = await pickScene(point);
    const ui = store().getState();
    const dev = api.stores.useDevelopStore.getState();
    if (!lab || !ui.picking || dev.photoId !== start.photoId) return;
    ui.setPicked(lab);
    const k = nearestPatch(readSceneParams(dev.paramBag), lab);
    if (k !== null) ui.setPatch(k);
  } catch (err) {
    console.warn("[colour-look-up-table] pick failed:", err);
  }
}

const PICK_TOOL: PickDragTool = { onPress: (point) => void pickAt(point) };

/** Hold the canvas's pick-drag tool while the picker is on, and let go when
 *  it goes off. Returns the unsubscribe. */
export function syncPickDrag(): () => void {
  return store().subscribe((state, prev) => {
    if (state.picking !== prev.picking) api.develop.setPickDrag(state.picking ? PICK_TOOL : null);
  });
}
