// The Colour Look Up Table panel in upstream's order: a preset menu, the
// patch chart, the patch selector with its colour picker, the lightness,
// green-magenta, blue-yellow and saturation sliders for the selected patch's
// target, whether those show offsets from the patch's colour or Lab values,
// then the colour space, the exposure reference (XYZ only), the colour
// smoothness, and calibrating with a colour chart. A drag writes the scope
// live and commits on release, so one gesture is one undo step; saturation
// scales the target as the drag found it, so a drag that touches a limit on
// its way doesn't bend the hue.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. The picker and the chart read
// the photo, so a mask's panel shows neither.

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
import { readSceneParams, sceneBagPatch } from "./scene-params";
import { store } from "./store";

/** Upstream's slider stops: green to white to magenta, blue to white to
 *  yellow. */
export const A_TRACK = "linear-gradient(to right, rgb(0, 255, 51), rgb(255, 255, 255), rgb(255, 0, 51))";
export const B_TRACK = "linear-gradient(to right, rgb(0, 0, 255), rgb(255, 255, 255), rgb(255, 255, 0))";

const TARGET_OPTIONS = [
  { value: "relative", label: "Relative" },
  { value: "absolute", label: "Absolute" },
];

const COLOUR_SPACE_OPTIONS: { value: ColourSpace; label: string }[] = [
  { value: "lab", label: "CIE Lab" },
  { value: "xyz", label: "CIE XYZ" },
];

const ANCHOR_OPTIONS: { value: Anchor; label: string }[] = [
  { value: "white", label: "White patch" },
  { value: "grey", label: "Middle grey" },
  { value: "none", label: "None" },
];

const RATING_LABEL = { "very good": "very good", good: "good", passable: "passable", bad: "bad" } as const;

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

function Calibration({ onAccept, onReuse }: { onAccept(): void; onReuse(): void }) {
  const { Slider } = api.components;
  const { Button, Field, Row, Select, Stack, Toggle } = api.ui;
  const state = calibration()((s) => s);
  const accuracy = state.accuracy?.summary;
  return (
    <Stack gap={6}>
      <Field label="Chart">
        <Select
          ariaLabel="Chart"
          title={TIPS.chart}
          value={String(state.chart)}
          options={CHARTS.map((c, i) => ({ value: String(i), label: c.name }))}
          onChange={(v) => setChart(Number(v))}
        />
      </Field>
      <div title={TIPS.safety}>
        <Slider label="Patch scale" value={state.safety} min={0} max={1} step={0.001} defaultValue={0.5} onChange={setSafety} />
      </div>
      <div title={TIPS.asTarget}>
        <Toggle label="Measure as target" ariaLabel="Measure as target" checked={state.asTarget} onChange={setAsTarget} />
      </div>
      <div title={TIPS.coloursOnly}>
        <Toggle
          label="Measure only the colours, not the luminance"
          ariaLabel="Measure only the colours, not the luminance"
          checked={state.coloursOnly}
          onChange={setColoursOnly}
        />
      </div>
      {accuracy ? (
        <div title={TIPS.accuracy}>
          <div style={{ fontWeight: 600 }}>{`Source accuracy: ${RATING_LABEL[accuracy.rating]}`}</div>
          <div>{`Input ΔE: avg. ${accuracy.avg.toFixed(2)}; max. ${accuracy.max.toFixed(2)} (patch ${accuracy.worst + 1})`}</div>
        </div>
      ) : null}
      <Row gap={6} justify="end">
        <Button size="sm" title={TIPS.reuse} onClick={onReuse}>
          Reuse last calibration
        </Button>
        <Button size="sm" title={TIPS.measure} onClick={() => void measure()}>
          Measure
        </Button>
        <Button size="sm" title={TIPS.accept} disabled={state.pending === null} onClick={onAccept}>
          Accept
        </Button>
      </Row>
    </Stack>
  );
}

export function ColourLutPanel() {
  const { useEffect, useRef } = React;
  const { Slider, PickerIcon } = api.components;
  const { Button, Field, Row, Section, Select, Stack, Toggle } = api.ui;
  const scope = api.develop.useParamScope();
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
  const commit = (what: string) => scope.commit(`Colour Look Up Table ${what}`);
  const saturationBase = useRef<Params | null>(null);
  const calibrating = !inMask && cal.open;

  // The picker belongs to the dock's panel: closing it, or another tool
  // taking the canvas, ends it. So does calibration, which holds the canvas.
  useEffect(() => {
    if (inMask) return;
    return () => {
      store().getState().setPicking(false);
      if (calibration().getState().open) {
        setOpen(false);
        releaseChartTool();
      }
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

  const slider = (label: string, tip: string, value: number, range: { min: number; max: number }, reset: number, edit: Edit, track?: string) => (
    <div title={tip}>
      <Slider
        label={label}
        value={value}
        min={range.min}
        max={range.max}
        step={0.01}
        defaultValue={reset}
        trackBackground={track}
        onChange={(v) => apply(edit(live(), k, v, absolute))}
        onCommit={() => commit(label.toLowerCase())}
      />
    </div>
  );

  const setting = (patch: Partial<Params>, what: string) => {
    apply({ ...live(), ...patch });
    commit(what);
  };

  return (
    <Stack gap={6} style={{ padding: 8 }}>
      <Select
        ariaLabel="Colour Look Up Table preset"
        value=""
        placeholder="Presets"
        options={PRESETS.map((pr) => ({ value: pr.id, label: pr.label }))}
        onChange={(id) => {
          const preset = PRESETS.find((pr) => pr.id === id);
          if (!preset) return;
          cancelPreview();
          scope.setParams(sceneBagPatch(preset.params));
          commit(`preset: ${preset.label}`);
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
          commit(what);
        }}
      />
      {values && source ? (
        <>
          <Row gap={6} align="center">
            <div style={{ flex: 1 }}>
              <Select
                ariaLabel="Patch"
                title={TIPS.patch}
                value={String(k)}
                options={p.patches.map((_, i) => ({ value: String(i), label: `Patch ${i + 1}` }))}
                onChange={(v) => store().getState().setPatch(Number(v))}
              />
            </div>
            {inMask ? null : (
              <Button
                size="sm"
                active={picking}
                title={TIPS.picker}
                aria-label="Pick a colour"
                aria-pressed={picking}
                onClick={() => store().getState().setPicking(!picking)}
              >
                <PickerIcon size={12} />
              </Button>
            )}
          </Row>
          {slider("Lightness", TIPS.L, values.L, RANGES.L, absolute ? source[0] : 0, setLightness)}
          {slider("Green-magenta offset", TIPS.a, values.a, RANGES.ab, absolute ? source[1] : 0, setGreenMagenta, A_TRACK)}
          {slider("Blue-yellow offset", TIPS.b, values.b, RANGES.ab, absolute ? source[2] : 0, setBlueYellow, B_TRACK)}
          <div title={TIPS.C}>
            <Slider
              label="Saturation"
              value={values.C}
              min={RANGES.C.min}
              max={RANGES.C.max}
              step={0.01}
              defaultValue={absolute ? Math.hypot(source[1], source[2]) : 0}
              onChange={(v) => {
                saturationBase.current ??= live();
                apply(setSaturation(saturationBase.current, k, v, absolute));
              }}
              onCommit={() => {
                saturationBase.current = null;
                commit("saturation");
              }}
            />
          </div>
          <Field label="Target colour">
            <Select
              ariaLabel="Target colour"
              title={TIPS.target}
              value={absolute ? "absolute" : "relative"}
              options={TARGET_OPTIONS}
              onChange={(v) => store().getState().setAbsolute(v === "absolute")}
            />
          </Field>
        </>
      ) : null}
      <Field label="Colour space">
        <Select
          ariaLabel="Colour space"
          title={TIPS.colourSpace}
          value={committed.colourSpace}
          options={COLOUR_SPACE_OPTIONS}
          onChange={(v) => setting({ colourSpace: v as ColourSpace }, "colour space")}
        />
      </Field>
      {committed.colourSpace === "xyz" ? (
        <Field label="Exposure reference">
          <Select
            ariaLabel="Exposure reference"
            title={TIPS.anchor}
            value={committed.anchor}
            options={ANCHOR_OPTIONS}
            onChange={(v) => setting({ anchor: v as Anchor }, "exposure reference")}
          />
        </Field>
      ) : null}
      <div title={TIPS.smoothness}>
        <Slider
          label="Colour smoothness"
          value={100 * committed.smoothness}
          min={0}
          max={100}
          step={0.5}
          defaultValue={0}
          onChange={(v) => apply({ ...live(), smoothness: v / 100 })}
          onCommit={() => commit("colour smoothness")}
        />
      </div>
      {inMask ? null : (
        <div title={TIPS.calibrate}>
          <Section
            title="Calibrate with a colour chart"
            right={<Toggle ariaLabel="Calibrate with a colour chart" checked={calibrating} onChange={toggleCalibration} />}
          >
            {calibrating ? <Calibration onAccept={() => accept(scope)} onReuse={() => reuse(scope)} /> : null}
          </Section>
        </div>
      )}
    </Stack>
  );
}
