// The Colour Look Up Table panel in upstream's order: a preset menu, the
// patch chart, the patch selector with its colour picker, the lightness,
// tint (green-magenta), blue-yellow and saturation sliders for the selected
// patch's target, whether those show offsets from the patch's colour or Lab values,
// then the colour space, the exposure reference (XYZ only), the colour
// smoothness, and calibrating with a colour chart. A drag writes the scope
// live and commits on release, so one gesture is one undo step; saturation
// scales the target as the drag found it, so a drag that touches a limit on
// its way doesn't bend the hue.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. The picker and the chart read
// the photo, so a mask's panel shows neither.
//
// The sliders step by 0.1: core's value box is 48 px wide, and a 0.01 step
// on these ranges gives six characters ("+17.89") that Larger text cuts.

import {
  accept,
  calibration,
  cancelPreview,
  measure,
  previewOf,
  reuse,
  setAsTarget,
  setChart,
  setColoursOnly,
  setOpen,
  setSafety,
} from "./calibration";
import { holdChartTool, releaseChartTool } from "./ChartOverlay";
import { CHARTS } from "./charts";
import { PatchGrid } from "./Grid";
import type { Anchor, ColourSpace, Params } from "./model";
import { RANGES, setBlueYellow, setGreenMagenta, setLightness, setSaturation, sliderValues } from "./patches";
import { PRESETS } from "./presets";
import { React, api } from "./rt";
import { ANCHORS, ANCHOR_LABELS, COLOUR_SPACES, COLOUR_SPACE_LABELS, patchCountText, readSceneParams, sceneBagPatch } from "./scene-params";
import { store } from "./store";

/** Upstream's slider stops: green to white to magenta, blue to white to
 *  yellow. */
export const A_TRACK = "linear-gradient(to right, rgb(0, 255, 51), rgb(255, 255, 255), rgb(255, 0, 51))";
export const B_TRACK = "linear-gradient(to right, rgb(0, 0, 255), rgb(255, 255, 255), rgb(255, 255, 0))";

const TARGET_OPTIONS = [
  { value: "relative", label: "Relative" },
  { value: "absolute", label: "Absolute" },
];

const COLOUR_SPACE_OPTIONS = COLOUR_SPACES.map((value, i): { value: ColourSpace; label: string } => ({ value, label: COLOUR_SPACE_LABELS[i] }));

const ANCHOR_OPTIONS = ANCHORS.map((value, i): { value: Anchor; label: string } => ({ value, label: ANCHOR_LABELS[i] }));

export const RATING_LABEL = { "very good": "very good", good: "good", passable: "passable", bad: "bad" } as const;

const TIPS = {
  patch: "The patch to edit. With the picker on, click the photo to select the patch nearest that colour.",
  picker: "Pick a colour from the photo: selects the nearest patch, and Shift+click on the chart puts the colour on a patch. Esc ends.",
  L: "The target's lightness: lower darkens the patch's colour, higher brightens it.",
  a: "The target's green-magenta: lower shifts the patch's colour towards green, higher towards magenta.",
  b: "The target's blue-yellow: lower shifts the patch's colour towards blue, higher towards yellow.",
  C: "The target's saturation: scales its green-magenta and blue-yellow together, keeping the hue.",
  target: "Relative: the sliders show how far the target is from the patch's colour. Absolute: they show the target's Lab values.",
  colourSpace:
    "CIE Lab maps the patches' Lab values as they are. CIE XYZ first sets the exposure by a reference patch, so the photo's exposure is kept.",
  anchor: "The patch that sets the exposure in CIE XYZ: the brightest, the one nearest middle grey, or none.",
  smoothness:
    "Smooths the colour mapping: less overshoot, and less noise and edge amplification where colours change steeply, at the cost of a small fit error. 0 keeps the exact interpolation.",
  calibrate: "Fill the patches with the colours of a colour chart measured in the photo. Place the box's corners on the chart's corners.",
  chart: "The make and kind of your chart.",
  safety: "How much of each patch is read: lower keeps to its centre.",
  asTarget:
    "Write the measurement as the target and the chart's colours as the source: this turns a calibration into a look, such as a film simulation measured from a camera JPEG.",
  coloursOnly: "Keep the source's lightness on the measured target, so the calibration or look only changes the colours.",
  accuracy: "ΔE is the CIE 2000 colour difference between the chart's colours and the ones measured.",
  reuse: "Apply the last calibration accepted, on any photo.",
  measure: "Measure the chart in the photo, and preview the result.",
  accept: "Accept the measured colours and fill the patches.",
};

type Edit = (p: Params, k: number, v: number, absolute: boolean) => Params;

const STEP = 0.1;
const SMOOTHNESS_STEP = 0.5;

/** A value on the sliders' 0.1 step, as core prints it raw; a tiny negative
 *  offset reads 0, not -0. Core leaves a typed value off the step, so what is
 *  stored is snapped too, or the box would misstate it. */
const snap = (v: number): number => Math.round(v * 10) / 10 || 0;

/** A changed value as stored: snapped, except the reset value, which core
 *  passes as given on a double-click. In Absolute mode that is the patch's
 *  own colour, off the step, and only the exact value restores it. */
const stored = (v: number, reset: number): number => (v === reset ? v : snap(v));

/** Smoothness in percent on its 0.5 step. A typed value can fall outside
 *  0 to 100, and a bag past 1 reads as the defaults. */
const smoothnessPercent = (v: number): number => Math.min(100, Math.max(0, Math.round(v / SMOOTHNESS_STEP) * SMOOTHNESS_STEP));

const SCALE_STEP = 0.01;

/** The patch scale on its 0.01 step, within 0 to 1; dividing rather than
 *  multiplying by the step keeps 0.57 from printing as 0.5700000000000001. */
const patchScale = (v: number): number => Math.min(1, Math.max(0, Math.round(v * 100) / 100));

// A dock panel unmounts and mounts again when it floats or docks back, so the
// picker and calibration end only once no dock copy has come back by the
// next task.
let dockPanels = 0;
let closing: ReturnType<typeof setTimeout> | null = null;

/** Drops a pending close, for deactivate(), which ends both itself. */
export function forgetPanelClose(): void {
  if (closing !== null) clearTimeout(closing);
  closing = null;
  dockPanels = 0;
}

function endWhenClosed(): void {
  if (closing !== null) clearTimeout(closing);
  closing = setTimeout(() => {
    closing = null;
    if (dockPanels > 0) return;
    store().getState().setPicking(false);
    if (calibration().getState().open) {
      setOpen(false);
      releaseChartTool();
    }
  }, 0);
}

/** A switch with its label before it and the switch at the row's end, in line
 *  with a Section header's. Core's Preferences ToggleField lays out the same
 *  way; the kit Toggle puts its switch straight after the label. The row is a
 *  label, so a click on the text flips the switch as ToggleField's does. */
function ToggleRow({ label, title, checked, onChange }: { label: string; title: string; checked: boolean; onChange(checked: boolean): void }) {
  const { Row, Text, Toggle } = api.ui;
  return (
    <label style={{ display: "block" }}>
      <Row gap={8} align="center" justify="space-between">
        <Text title={title}>{label}</Text>
        <Toggle ariaLabel={label} title={title} checked={checked} onChange={onChange} />
      </Row>
    </label>
  );
}

function Calibration({ onAccept, onReuse }: { onAccept(): void; onReuse(): void }) {
  const { Slider } = api.components;
  const { Button, Field, Row, Select, Stack, Text } = api.ui;
  const t = api.i18n.useT();
  const state = calibration()((s) => s);
  const accuracy = state.accuracy?.summary;
  return (
    <Stack gap={6}>
      <Field label={t("Chart")}>
        <Select
          ariaLabel={t("Chart")}
          title={t(TIPS.chart)}
          value={String(state.chart)}
          options={CHARTS.map((c, i) => ({ value: String(i), label: t(c.name) }))}
          onChange={(v) => setChart(Number(v))}
        />
      </Field>
      <Slider
        label={t("Patch scale")}
        title={t(TIPS.safety)}
        value={patchScale(state.safety)}
        min={0}
        max={1}
        step={SCALE_STEP}
        defaultValue={0.5}
        onChange={(v) => setSafety(patchScale(v))}
      />
      <ToggleRow label={t("Measure as target")} title={t(TIPS.asTarget)} checked={state.asTarget} onChange={setAsTarget} />
      <ToggleRow
        label={t("Measure only the colours, not the luminance")}
        title={t(TIPS.coloursOnly)}
        checked={state.coloursOnly}
        onChange={setColoursOnly}
      />
      {accuracy ? (
        <Field label={t("Source accuracy")} title={t(TIPS.accuracy)}>
          <Stack gap={2}>
            <Text selectable>{t(RATING_LABEL[accuracy.rating])}</Text>
            <Text selectable tone="secondary">
              {t("Input ΔE: avg. {avg}; max. {max} (patch {patch})", {
                avg: accuracy.avg.toFixed(2),
                max: accuracy.max.toFixed(2),
                patch: accuracy.worst + 1,
              })}
            </Text>
          </Stack>
        </Field>
      ) : null}
      {/* Measure and Accept wrap as one, so a narrow dock never leaves Accept
          alone on a line. */}
      <Row gap={6} justify="end" wrap>
        <Button size="sm" title={t(TIPS.reuse)} onClick={onReuse}>
          {t("Reuse last calibration")}
        </Button>
        <Row gap={6}>
          <Button size="sm" title={t(TIPS.measure)} onClick={() => void measure()}>
            {t("Measure")}
          </Button>
          <Button size="sm" title={t(TIPS.accept)} disabled={state.pending === null} onClick={onAccept}>
            {t("Accept")}
          </Button>
        </Row>
      </Row>
    </Stack>
  );
}

export function ColourLutPanel() {
  const { useEffect, useRef } = React;
  const { Slider, PickerIcon } = api.components;
  const { Button, Field, Row, Section, Select, Stack, Toggle } = api.ui;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const selected = store()((s) => s.patch);
  const absolute = store()((s) => s.absolute);
  const picking = store()((s) => s.picking);
  const picked = store()((s) => s.picked);
  const cal = calibration()((s) => s);
  const holdsPickDrag = api.develop.usePickDragHeld();
  const holdsCanvas = api.develop.useCanvasToolHeld();
  const inMask = scope.maskId !== null;
  const committed = readSceneParams(scope.getParams());
  const p = (!inMask && previewOf(committed, cal)) || committed;
  // Drags outrun React's renders, so each change starts from the bag the
  // scope holds now rather than this render's snapshot.
  const live = (): Params => readSceneParams(scope.getParams());
  const apply = (next: Params) => {
    cancelPreview();
    scope.setParams(sceneBagPatch(next));
  };
  const commit = (what: string, detail?: string) => scope.commit(`Colour Look Up Table ${what}`, detail ? { detail } : undefined);
  const patchCount = () => patchCountText(live().patches.length);
  const saturationBase = useRef<Params | null>(null);
  const calibrating = !inMask && cal.open;

  // The picker belongs to the dock's panel: closing it, or another tool
  // taking the canvas, ends it. So does calibration, which holds the canvas.
  useEffect(() => {
    if (inMask) return;
    dockPanels++;
    return () => {
      dockPanels--;
      endWhenClosed();
    };
  }, [inMask]);
  useEffect(() => {
    if (!inMask && picking && !holdsPickDrag) store().getState().setPicking(false);
  }, [inMask, picking, holdsPickDrag]);
  useEffect(() => {
    if (!inMask && cal.open && !holdsCanvas) setOpen(false);
  }, [inMask, cal.open, holdsCanvas]);

  const toggleCalibration = (open: boolean) => {
    setOpen(open);
    if (open) holdChartTool();
    else releaseChartTool();
  };

  const count = p.patches.length;
  const k = Math.min(selected, count - 1);
  const values = k >= 0 ? sliderValues(p, k, absolute) : null;
  const source = k >= 0 ? p.patches[k].source : null;
  const saturationReset = absolute && source ? Math.hypot(source[1], source[2]) : 0;

  const slider = (label: string, tip: string, value: number, range: { min: number; max: number }, reset: number, edit: Edit, track?: string) => (
    <Slider
      label={t(label)}
      title={t(tip)}
      value={snap(value)}
      min={range.min}
      max={range.max}
      step={STEP}
      defaultValue={reset}
      trackBackground={track}
      onChange={(v) => apply(edit(live(), k, stored(v, reset), absolute))}
      // Undo's step names are stored with the edit, so they stay English.
      onCommit={() => commit(label.toLowerCase(), `Patch ${k + 1}`)}
    />
  );

  const setting = (patch: Partial<Params>, what: string, detail: string) => {
    apply({ ...live(), ...patch });
    commit(what, detail);
  };

  return (
    // A mask's copy sits in the mask card, which insets its body already.
    <Stack gap={6} style={inMask ? undefined : { padding: 12 }}>
      <Select
        ariaLabel={t("Colour Look Up Table preset")}
        value=""
        placeholder={t("Presets")}
        options={PRESETS.map((pr) => ({ value: pr.id, label: t(pr.label) }))}
        onChange={(id) => {
          const preset = PRESETS.find((pr) => pr.id === id);
          if (!preset) return;
          cancelPreview();
          scope.setParams(sceneBagPatch(preset.params));
          commit("preset", `${preset.label} · ${patchCount()}`);
        }}
      />
      <PatchGrid
        params={p}
        edits={committed}
        selected={k}
        picked={inMask ? null : picked}
        onSelect={(patch) => store().getState().setPatch(patch)}
        onEdit={(next, what) => {
          apply(next);
          commit(what, patchCount());
        }}
      />
      {values && source ? (
        <>
          <Row gap={6} align="stretch">
            {/* A flex box, not a block: a block's line box would stand the
                row taller than the selector, and the picker stretched to it. */}
            <div style={{ flex: 1, display: "flex", minWidth: 0 }}>
              <Select
                ariaLabel={t("Patch")}
                title={t(TIPS.patch)}
                value={String(k)}
                options={p.patches.map((_, i) => ({ value: String(i), label: t("Patch {number}", { number: i + 1 }) }))}
                onChange={(v) => store().getState().setPatch(Number(v))}
              />
            </div>
            {inMask ? null : (
              <Button
                size="sm"
                active={picking}
                title={t(TIPS.picker)}
                aria-label={t("Pick a colour")}
                aria-pressed={picking}
                onClick={() => store().getState().setPicking(!picking)}
              >
                <PickerIcon size={12} />
              </Button>
            )}
          </Row>
          <Stack gap={2}>
            {slider("Lightness", TIPS.L, values.L, RANGES.L, absolute ? source[0] : 0, setLightness)}
            {slider("Tint", TIPS.a, values.a, RANGES.ab, absolute ? source[1] : 0, setGreenMagenta, A_TRACK)}
            {slider("Blue-yellow", TIPS.b, values.b, RANGES.ab, absolute ? source[2] : 0, setBlueYellow, B_TRACK)}
            <Slider
              label={t("Saturation")}
              title={t(TIPS.C)}
              value={snap(values.C)}
              min={RANGES.C.min}
              max={RANGES.C.max}
              step={STEP}
              defaultValue={saturationReset}
              onChange={(v) => {
                saturationBase.current ??= live();
                apply(setSaturation(saturationBase.current, k, stored(v, saturationReset), absolute));
              }}
              onCommit={() => {
                saturationBase.current = null;
                commit("saturation");
              }}
            />
          </Stack>
          <Field label={t("Target colour")}>
            <Select
              ariaLabel={t("Target colour")}
              title={t(TIPS.target)}
              value={absolute ? "absolute" : "relative"}
              options={TARGET_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
              onChange={(v) => store().getState().setAbsolute(v === "absolute")}
            />
          </Field>
        </>
      ) : null}
      <Field label={t("Colour space")}>
        <Select
          ariaLabel={t("Colour space")}
          title={t(TIPS.colourSpace)}
          value={committed.colourSpace}
          options={COLOUR_SPACE_OPTIONS}
          onChange={(v) => setting({ colourSpace: v as ColourSpace }, "colour space", COLOUR_SPACE_OPTIONS.find((o) => o.value === v)?.label ?? v)}
        />
      </Field>
      {committed.colourSpace === "xyz" ? (
        <Field label={t("Exposure reference")}>
          <Select
            ariaLabel={t("Exposure reference")}
            title={t(TIPS.anchor)}
            value={committed.anchor}
            options={ANCHOR_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
            onChange={(v) => setting({ anchor: v as Anchor }, "exposure reference", ANCHOR_OPTIONS.find((o) => o.value === v)?.label ?? v)}
          />
        </Field>
      ) : null}
      <Slider
        label={t("Smoothness")}
        title={t(TIPS.smoothness)}
        value={smoothnessPercent(100 * committed.smoothness)}
        min={0}
        max={100}
        step={SMOOTHNESS_STEP}
        defaultValue={0}
        onChange={(v) => apply({ ...live(), smoothness: smoothnessPercent(v) / 100 })}
        onCommit={() => commit("smoothness", `${smoothnessPercent(100 * live().smoothness)}`)}
      />
      {inMask ? null : (
        <Section
          title={t("Calibrate with a colour chart")}
          titleTip={t(TIPS.calibrate)}
          right={
            <Toggle ariaLabel={t("Calibrate with a colour chart")} title={t(TIPS.calibrate)} checked={calibrating} onChange={toggleCalibration} />
          }
        >
          {calibrating ? <Calibration onAccept={() => accept(scope)} onReuse={() => reuse(scope)} /> : null}
        </Section>
      )}
    </Stack>
  );
}
