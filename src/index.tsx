// Colour Look Up Table, a Safelight extension (GPL-3.0-or-later).
//
// darktable's color look up table: up to 49 patches, each taking a colour to
// a target, and every other colour carried along a thin-plate spline in Lab.
// Registers the scene-referred stage (scene-stage.ts, libre-dt-lab's rework)
// and the Develop panel (Panel.tsx), which also edits a mask's patches in the
// Masking panel, and holds the canvas's pick-drag tool while the panel's
// picker is on (picker.ts).

import { calibration, cancelPreview, initCalibration, stopCalibration } from "./calibration";
import { ColourLutPanel, forgetPanelClose } from "./Panel";
import { syncPickDrag } from "./picker";
import { api, initRuntime } from "./rt";
import type { SafelightAPI } from "./safelight";
import { EXT_ID, SCENE_KEYS, SCENE_STAGE_ID, sceneKey, sceneResetPatch } from "./scene-params";
import { sceneStage } from "./scene-stage";
import { initStore, store } from "./store";

export const PANEL_ID = `${EXT_ID}.panel`;

// Null until activate() runs.
let activeHost: SafelightAPI | null = null;
let stopPickDrag: (() => void) | null = null;

function reset(): void {
  cancelPreview();
  const dev = api.stores.useDevelopStore.getState();
  dev.setDynParams(sceneResetPatch());
  void dev.commitEdit("Colour Look Up Table reset", { detail: "All settings" });
}

export function activate(host: SafelightAPI): void {
  initRuntime(host);
  initStore();
  initCalibration();
  activeHost = host;
  stopPickDrag = syncPickDrag();
  // While every target sits on its source `active` is 0: the renderer leaves
  // the stage out, so an untouched photo renders bit for bit unchanged.
  host.registerProcessingStage(sceneStage());
  host.registerPanel({
    id: PANEL_ID,
    title: "Colour Look Up Table",
    component: ColourLutPanel,
    defaultDock: { module: "develop", direction: "right", width: 268 },
    modules: ["develop"],
    onReset: reset,
    mask: { component: ColourLutPanel, owns: SCENE_KEYS.map(sceneKey) },
  });
}

export function deactivate(): void {
  const host = activeHost;
  if (!host) return;
  activeHost = null;
  // A throw here would skip the host's sweep of this extension's
  // registrations, so a failure is logged instead.
  try {
    forgetPanelClose();
    store().getState().setPicking(false);
    stopPickDrag?.();
    stopPickDrag = null;
    host.develop.setPickDrag(null);
    if (calibration().getState().open) host.develop.setCanvasTool(null);
    stopCalibration();
    host.unregisterProcessingStage(SCENE_STAGE_ID);
  } catch (err) {
    console.warn("[colour-look-up-table] deactivate failed:", err);
  }
}
