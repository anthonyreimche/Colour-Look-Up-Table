// Calibrating with a colour chart (upstream's "calibrate with a color chart"
// section), the session state and its actions; the overlay (ChartOverlay.tsx)
// draws the box and the panel the controls.
//
// The chart, the patch scale, the two toggles, the box and the last accepted
// calibration live in the extension's settings, as upstream keeps them in its
// config, so they carry from photo to photo. The box is kept in source UV,
// so zoom and pan don't move it on the photo.
//
// Measure reads the stage's input (sample.ts) and takes each patch's mean
// inside the box (measure.ts). The result is pending until Accept: the view
// draws it through setViewValues, never the edit, and the panel shows the
// measured patches. As upstream solves a pending calibration in XYZ from the
// raw measured XYZ, so does the preview, except for a look measured for its
// colours only, whose targets the raw XYZ no longer describes. Any edit, a
// reset, a chart change, putting the box back at the view or another photo
// drops it. Accept writes the patches, as commit_params would have them, as
// one undo step, and keeps them for Reuse.

import { chartAt, CHARTS } from "./charts";
import { accuracySummary, type AccuracySummary } from "./deltae";
import type { Point } from "./homography";
import { previewParams, type Params, type PreviewMeasurement, type Vec3 } from "./model";
import { extractPatches, type PatchMeasure, type Quad } from "./measure";
import { api } from "./rt";
import type { AppStore, OverlayPoint, OverlayRect, ParamScope } from "./safelight";
import { LINEAR_REC709, captureStageInput } from "./sample";
import { patchCountText, readSceneParams, sceneBagPatch } from "./scene-params";

export const SETTING = Object.freeze({
  chart: "chart",
  safety: "safety",
  measureAsTarget: "measureAsTarget",
  coloursOnly: "coloursOnly",
  box: "box",
  lastCalibration: "lastCalibration",
});

/** gui_init's patch scale when none is stored. */
export const DEFAULT_SAFETY = 0.5;

export interface Pending {
  chart: number;
  measured: readonly PatchMeasure[];
}

export interface CalibrationState {
  open: boolean;
  /** The chart's index in CHARTS. */
  chart: number;
  /** The patch scale: how much of each patch is read, 0 to 1. */
  safety: number;
  asTarget: boolean;
  coloursOnly: boolean;
  /** The box's corners in source UV (TL, TR, BR, BL), or null for the view's. */
  box: Quad | null;
  pending: Pending | null;
  /** The last measurement's accuracy, which stays after Accept, as upstream's readout does. */
  accuracy: { summary: AccuracySummary; deltas: readonly number[] } | null;
}

/** What the overlay last laid out: the view's mapping and the box it drew. */
export interface ViewLayout {
  rect: OverlayRect;
  toScreen(u: number, v: number): OverlayPoint;
  box: Quad;
}

let current: AppStore<CalibrationState> | null = null;
let layout: ViewLayout | null = null;
let stopPhotoWatch: (() => void) | null = null;

const isPoint = (v: unknown): v is Point =>
  typeof v === "object" && v !== null && Number.isFinite((v as Point).x) && Number.isFinite((v as Point).y);

const isQuad = (v: unknown): v is Quad => Array.isArray(v) && v.length === 4 && v.every(isPoint);

const readBox = (v: unknown): Quad | null => (isQuad(v) ? v : null);

const sameVec = (a: Vec3, b: unknown): boolean => Array.isArray(b) && b.length === 3 && a.every((x, i) => x === b[i]);

/** A stored calibration, as params a bag can hold, or null: one the bag
 *  reads back unchanged. */
export function readCalibration(v: unknown): Params | null {
  if (typeof v !== "object" || v === null) return null;
  const stored = v as Partial<Params>;
  if (!Array.isArray(stored.patches)) return null;
  const params = readSceneParams(sceneBagPatch(stored as Params));
  const same =
    params.colourSpace === stored.colourSpace &&
    params.anchor === stored.anchor &&
    params.smoothness === stored.smoothness &&
    params.patches.length === stored.patches.length &&
    params.patches.every((k, i) => sameVec(k.source, stored.patches?.[i]?.source) && sameVec(k.target, stored.patches?.[i]?.target));
  return same ? params : null;
}

const chartIndex = (v: unknown): number => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < CHARTS.length ? v : 0);
const safetyValue = (v: unknown): number => (typeof v === "number" && v > 0 && v <= 1 ? v : DEFAULT_SAFETY);

export function initCalibration(): void {
  const s = api.settings;
  current = api.stores.create<CalibrationState>(() => ({
    open: false,
    chart: chartIndex(s.get<unknown>(SETTING.chart, 0)),
    safety: safetyValue(s.get<unknown>(SETTING.safety, DEFAULT_SAFETY)),
    asTarget: s.get<unknown>(SETTING.measureAsTarget, false) === true,
    coloursOnly: s.get<unknown>(SETTING.coloursOnly, false) === true,
    box: readBox(s.get<unknown>(SETTING.box, null)),
    pending: null,
    accuracy: null,
  }));
  stopPhotoWatch = api.stores.useDevelopStore.subscribe((state, prev) => {
    if (state.photoId !== prev.photoId) cancelPreview();
  });
}

export function stopCalibration(): void {
  stopPhotoWatch?.();
  stopPhotoWatch = null;
  if (current?.getState().pending) api.develop.setViewValues(null);
  current = null;
  layout = null;
}

export function calibration(): AppStore<CalibrationState> {
  if (!current) throw new Error("[colour-look-up-table] calibration() called before activate()");
  return current;
}

const set = (patch: Partial<CalibrationState>) => calibration().setState(patch);

export function setLayout(next: ViewLayout | null): void {
  layout = next;
}

/** The pending measurement as previewParams takes it. */
function measurement(state: CalibrationState, pending: Pending): PreviewMeasurement {
  return {
    measuredLab: pending.measured.map((m) => m.lab),
    referenceLab: chartAt(pending.chart).values.map((v) => v.lab),
    asTarget: state.asTarget,
    coloursOnly: state.coloursOnly,
  };
}

/** The params the panel shows while a calibration is pending, or null. */
export function previewOf(p: Params, state: CalibrationState): Params | null {
  return state.pending ? previewParams(p, measurement(state, state.pending)) : null;
}

const photoParams = (): Params => readSceneParams(api.stores.useDevelopStore.getState().paramBag);

function showPreview(): void {
  const state = calibration().getState();
  const pending = state.pending;
  if (!pending) return;
  const xyz: Vec3[] = pending.measured.map((m) => m.xyz);
  // A look measured for its colours only has the chart's lightness on its
  // targets, which the raw XYZ no longer describes: the solve takes their
  // Lab, as it does for the edit Accept writes.
  const measuredXyz = state.asTarget && state.coloursOnly ? undefined : { xyz, asTarget: state.asTarget };
  api.develop.setViewValues(sceneBagPatch(previewParams(photoParams(), measurement(state, pending)), measuredXyz));
}

/** _cancel_preview: the pending measurement dropped, and the view's with it. */
export function cancelPreview(): void {
  if (!current?.getState().pending) return;
  set({ pending: null });
  api.develop.setViewValues(null);
}

export function setOpen(open: boolean): void {
  if (!open) cancelPreview();
  set({ open });
}

export function setChart(chart: number): void {
  api.settings.set(SETTING.chart, chart);
  cancelPreview();
  set({ chart, accuracy: null });
}

export function setSafety(safety: number): void {
  api.settings.set(SETTING.safety, safety);
  set({ safety });
}

export function setAsTarget(asTarget: boolean): void {
  api.settings.set(SETTING.measureAsTarget, asTarget);
  set({ asTarget });
  showPreview();
}

export function setColoursOnly(coloursOnly: boolean): void {
  api.settings.set(SETTING.coloursOnly, coloursOnly);
  set({ coloursOnly });
  showPreview();
}

/** A new box (source UV), kept for the next photos; null goes back to the view's. */
export function setBox(box: Quad | null): void {
  api.settings.set(SETTING.box, box);
  if (box === null) {
    cancelPreview();
    set({ box, accuracy: null });
  } else set({ box });
}

/** The box in the frame's pixels: each corner through the view's mapping,
 *  then from the frame's box on screen to its pixels. */
function boxInFrame(view: ViewLayout, width: number, height: number): Quad {
  const { rect } = view;
  const at = ({ x, y }: Point): Point => {
    const s = view.toScreen(x, y);
    return { x: ((s.x - rect.x) / rect.w) * width, y: ((s.y - rect.y) / rect.h) * height };
  };
  const [a, b, c, d] = view.box;
  return [at(a), at(b), at(c), at(d)];
}

export async function measure(): Promise<void> {
  const view = layout;
  if (!view) return;
  cancelPreview();
  const { chart, safety } = calibration().getState();
  const photoId = api.stores.useDevelopStore.getState().photoId;
  const frame = await captureStageInput({ space: LINEAR_REC709 });
  if (!frame || !current?.getState().open || api.stores.useDevelopStore.getState().photoId !== photoId) return;
  const measured = extractPatches(frame, boxInFrame(view, frame.width, frame.height), chartAt(chart), safety);
  if (!measured) return;
  const deltas = measured.map((m) => m.deltaE);
  set({ pending: { chart, measured }, accuracy: { summary: accuracySummary(deltas), deltas } });
  showPreview();
}

/** _commit_profile_callback: the pending patches written as one undo step,
 *  and kept for Reuse. */
export function accept(scope: ParamScope): void {
  const state = calibration().getState();
  const pending = state.pending;
  if (!pending) return;
  const next = previewParams(readSceneParams(scope.getParams()), measurement(state, pending));
  cancelPreview();
  scope.setParams(sceneBagPatch(next));
  scope.commit("Colour Look Up Table calibration", { detail: patchCountText(next.patches.length) });
  api.settings.set(SETTING.lastCalibration, next);
}

/** _reuse_calibration_callback: the last accepted calibration, whole. */
export function reuse(scope: ParamScope): void {
  const last = readCalibration(api.settings.get<unknown>(SETTING.lastCalibration, null));
  if (!last) return;
  cancelPreview();
  scope.setParams(sceneBagPatch(last));
  scope.commit("Colour Look Up Table reuse calibration", { detail: patchCountText(last.patches.length) });
}
