// Calibrating with a colour chart, over the fake host: the section's switch
// holds the canvas with the chart overlay; Measure reads this stage's input
// inside the chart box and previews the result in the view only; Accept writes
// it as one undo step and keeps it for Reuse; any edit drops the preview. The
// box is dragged by its corners, double-click puts it back, and it is kept in
// the extension's settings in source UV.

import * as React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { calibration } from "../src/calibration";
import { CHARTS } from "../src/charts";
import { activate, deactivate } from "../src/index";
import { DEFAULT_PARAMS, linearSrgbFromLab, previewParams, type Params, type Vec3 } from "../src/model";
import { ColourLutPanel } from "../src/Panel";
import { store } from "../src/store";
import { SCENE_UNIFORM_KEYS, readSceneParams, sceneBagPatch, sceneKey } from "../src/scene-params";
import { VIEW_H, VIEW_W, fakeApi, type Rig } from "./support/fake-api";

let rig: Rig;

function open(initial: Params = DEFAULT_PARAMS): HTMLElement {
  rig = fakeApi(sceneBagPatch(initial));
  activate(rig.api);
  return render(<ColourLutPanel />).container;
}

const params = () => readSceneParams(rig.params());
const calibrate = () => screen.getByRole("switch", { name: "Calibrate with a colour chart" });
const lastView = () => rig.viewValues[rig.viewValues.length - 1];

/** A view of one linear colour, as a linear float capture hands it over. */
function uniformFrame(lab: Vec3) {
  const rgb = linearSrgbFromLab(lab);
  const data = new Float32Array(VIEW_W * VIEW_H * 4);
  for (let i = 0; i < VIEW_W * VIEW_H; i++) data.set([rgb[0], rgb[1], rgb[2], 1], 4 * i);
  return { data, width: VIEW_W, height: VIEW_H };
}

/** The overlay the held canvas tool draws, rendered as core would. */
function drawOverlay() {
  const tool = rig.canvasTool();
  if (!tool) throw new Error("no canvas tool held");
  const Overlay = tool.overlay;
  return render(<Overlay rect={{ x: 0, y: 0, w: VIEW_W, h: VIEW_H }} />).container;
}

async function measure(lab: Vec3 = [50, 0, 0]) {
  rig.setFrame(uniformFrame(lab));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Measure" })));
}

afterEach(() => {
  cleanup();
  deactivate();
});

describe("the calibration section", () => {
  it("holds the canvas with the chart overlay while it is on", () => {
    open();
    expect(rig.canvasTool()).toBeNull();
    expect(screen.queryByRole("button", { name: "Measure" })).toBeNull();
    fireEvent.click(calibrate());
    expect(rig.canvasTool()).not.toBeNull();
    expect(screen.getByRole("combobox", { name: "Chart" })).toBeTruthy();
    fireEvent.click(calibrate());
    expect(rig.canvasTool()).toBeNull();
  });

  it("turns off when another tool takes the canvas, or on Escape", () => {
    open();
    fireEvent.click(calibrate());
    act(() => rig.releaseCanvasTool());
    expect((calibrate() as HTMLInputElement).checked).toBe(false);
    fireEvent.click(calibrate());
    act(() => rig.canvasTool()?.onEscape?.());
    expect((calibrate() as HTMLInputElement).checked).toBe(false);
  });

  it("explains itself on its header's title and switch, not across the whole section", () => {
    const root = open();
    fireEvent.click(calibrate());
    const tip = /^Fill the patches with the colours of a colour chart/;
    expect(screen.getByText("Calibrate with a colour chart").getAttribute("title")).toMatch(tip);
    expect(calibrate().getAttribute("title")).toMatch(tip);
    expect(root.querySelector("section")?.closest("[title]")).toBeNull();
  });

  it("gives its controls their own tooltips, with no wrapper around them", () => {
    const root = open();
    fireEvent.click(calibrate());
    const scale = rig.sliders(root).find((s) => s.label === "Patch scale");
    expect(scale?.title).toMatch(/^How much of each patch is read/);
    expect(screen.getByText(/^Patch scale /).parentElement?.closest("[title]")).toBeNull();
    for (const [name, tip] of [
      ["Measure as target", /^Write the measurement as the target/],
      ["Measure only the colours, not the luminance", /^Keep the source's lightness/],
    ] as const) {
      const toggle = screen.getByRole("switch", { name });
      expect(toggle.getAttribute("title")).toMatch(tip);
      expect(toggle.parentElement?.closest("[title]")).toBeNull();
    }
  });

  it("lines its toggles' switches up with the header's, at the row's end", () => {
    open();
    fireEvent.click(calibrate());
    for (const name of ["Measure as target", "Measure only the colours, not the luminance"]) {
      const label = screen.getByText(name);
      expect(label.getAttribute("data-kit-text")).toBe("sm");
      const row = label.closest("[data-row]");
      expect(row?.getAttribute("data-justify")).toBe("space-between");
      expect(row?.lastElementChild).toBe(screen.getByRole("switch", { name }));
    }
  });

  it("steps the patch scale by 0.01, so its value fits core's value box", () => {
    const root = open();
    fireEvent.click(calibrate());
    const scale = () => rig.sliders(root).find((s) => s.label === "Patch scale");
    expect(scale()?.step).toBe(0.01);
    act(() => scale()?.onChange(0.537));
    expect(calibration().getState().safety).toBe(0.54);
    expect(scale()?.value).toBe(0.54);
    act(() => scale()?.onChange(0.5712));
    expect(scale()?.value).toBe(0.57);
    act(() => scale()?.onChange(1.5));
    expect(calibration().getState().safety).toBe(1);
  });

  it("lets its buttons wrap in a narrow dock, keeping Measure and Accept together", () => {
    open();
    fireEvent.click(calibrate());
    const pair = screen.getByRole("button", { name: "Measure" }).closest("[data-row]");
    expect(pair?.contains(screen.getByRole("button", { name: "Accept" }))).toBe(true);
    expect(pair?.contains(screen.getByRole("button", { name: "Reuse last calibration" }))).toBe(false);
    expect(pair?.getAttribute("data-wrap")).toBeNull();
    const row = pair?.parentElement?.closest("[data-row]");
    expect(row?.contains(screen.getByRole("button", { name: "Reuse last calibration" }))).toBe(true);
    expect(row?.getAttribute("data-wrap")).toBe("true");
  });

  it("flips a toggle from its label, as core's Preferences rows do", () => {
    open();
    fireEvent.click(calibrate());
    for (const [name, read] of [
      ["Measure as target", () => calibration().getState().asTarget],
      ["Measure only the colours, not the luminance", () => calibration().getState().coloursOnly],
    ] as const) {
      const before = read();
      fireEvent.click(screen.getByText(name));
      expect(read()).toBe(!before);
      expect((screen.getByRole("switch", { name }) as HTMLInputElement).checked).toBe(!before);
    }
  });

  it("stays on, with the picker, when the panel floats or docks again", async () => {
    open();
    fireEvent.click(calibrate());
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    drawOverlay();
    await measure();
    act(() => {
      cleanup();
      render(<ColourLutPanel />);
    });
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(calibration().getState().open).toBe(true);
    expect(calibration().getState().pending).not.toBeNull();
    expect(rig.canvasTool()).not.toBeNull();
    expect(store().getState().picking).toBe(true);
    expect((calibrate() as HTMLInputElement).checked).toBe(true);
  });

  it("ends with the picker once the panel is closed", async () => {
    open();
    fireEvent.click(calibrate());
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    cleanup();
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(calibration().getState().open).toBe(false);
    expect(rig.canvasTool()).toBeNull();
    expect(store().getState().picking).toBe(false);
  });

  it("is not offered in a mask's panel", () => {
    rig = fakeApi(sceneBagPatch(DEFAULT_PARAMS));
    activate(rig.api);
    rig.setMask("mask-1");
    render(<ColourLutPanel />);
    expect(screen.queryByRole("switch", { name: "Calibrate with a colour chart" })).toBeNull();
  });

  it("keeps the chart, patch scale and toggles in the extension's settings", () => {
    open();
    fireEvent.click(calibrate());
    fireEvent.change(screen.getByRole("combobox", { name: "Chart" }), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("switch", { name: "Measure as target" }));
    fireEvent.click(screen.getByRole("switch", { name: "Measure only the colours, not the luminance" }));
    expect(rig.settings.get("chart")).toBe(4);
    expect(rig.settings.get("measureAsTarget")).toBe(true);
    expect(rig.settings.get("coloursOnly")).toBe(true);
  });
});

describe("measuring", () => {
  it("reads this stage's input as linear Rec.709 and previews the result in the view only", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure();
    expect(rig.captures.map((c) => c.options)).toEqual([
      { point: "stage-input", stage: "colour-look-up-table.scene", space: { encoding: "linear", primaries: "rec709" } },
    ]);
    const view = lastView();
    expect(view?.[sceneKey("active")]).toBe(1);
    expect(rig.params()).toEqual(sceneBagPatch(DEFAULT_PARAMS));
    expect(rig.commits).toEqual([]);
    expect(screen.getByText("Source accuracy").tagName).toBe("LABEL");
    expect(screen.getByText("Source accuracy").getAttribute("title")).toMatch(/^ΔE is the CIE 2000 colour difference/);
    expect(screen.getByText("Source accuracy").parentElement?.closest("[title]")).toBeNull();
    expect(screen.getByText(/^(very good|good|passable|bad)$/)).toBeTruthy();
    expect(screen.getByText(/^Input ΔE: avg\. \d+\.\d\d; max\. \d+\.\d\d \(patch \d+\)$/)).toBeTruthy();
  });

  it("shows the accuracy in the kit's text, which follows the UI scale", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure();
    const verdict = screen.getByText(/^(very good|good|passable|bad)$/);
    const detail = screen.getByText(/^Input ΔE: /);
    expect(verdict.getAttribute("data-kit-text")).toBe("sm");
    expect(detail.getAttribute("data-kit-text")).toBe("sm");
  });

  it("falls back to the scene with this stage off on a host without stage-input", async () => {
    open();
    rig.setCapturePoints(undefined);
    fireEvent.click(calibrate());
    drawOverlay();
    await measure();
    expect(rig.captures[0].options).toEqual({
      point: "scene",
      paramBag: { [sceneKey("active")]: 0 },
      space: { encoding: "linear", primaries: "rec709" },
    });
  });

  it("shows the measured patches on the chart while the preview is pending", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure([50, 0, 0]);
    expect(screen.getByRole("button", { name: "Patch 1" }).getAttribute("title")).toMatch(/^L 50\.00 {2}a -?0\.00 {2}b -?0\.00\n/);
  });

  it("accepts the measurement as one undo step and keeps it for Reuse", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure([50, 0, 0]);
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    const chart = CHARTS[0];
    const p = params();
    expect(p.patches).toHaveLength(chart.patches);
    for (const [k, patch] of p.patches.entries()) {
      expect(patch.source[0]).toBeCloseTo(50, 3);
      expect(patch.target).toEqual([...chart.values[k].lab]);
    }
    expect(p.colourSpace).toBe("xyz");
    expect(rig.commits).toEqual(["Colour Look Up Table calibration"]);
    expect(rig.details).toEqual(["24 patches"]);
    expect(lastView()).toBeNull();
    expect(rig.settings.get("lastCalibration")).toEqual(p);
  });

  it("swaps the sides with Measure as target, and keeps the source lightness with colours only", async () => {
    open();
    fireEvent.click(calibrate());
    fireEvent.click(screen.getByRole("switch", { name: "Measure as target" }));
    fireEvent.click(screen.getByRole("switch", { name: "Measure only the colours, not the luminance" }));
    drawOverlay();
    await measure([50, 0, 0]);
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    const chart = CHARTS[0];
    for (const [k, patch] of params().patches.entries()) {
      expect(patch.source).toEqual([...chart.values[k].lab]);
      expect(patch.target[0]).toBe(chart.values[k].lab[0]);
      expect(patch.target[1]).toBeCloseTo(0, 3);
    }
  });

  it("previews what Accept writes", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure([50, 0, 0]);
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    const view = rig.viewValues.find((v) => v !== null);
    expect(view?.[sceneKey("source")]).toEqual(rig.params()[sceneKey("source")]);
    expect(view?.[sceneKey("target")]).toEqual(rig.params()[sceneKey("target")]);
  });

  it("drops the preview on any edit", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure();
    fireEvent.change(screen.getByRole("combobox", { name: "Colour space" }), { target: { value: "lab" } });
    expect(lastView()).toBeNull();
    expect((screen.getByRole("button", { name: "Accept" }) as HTMLButtonElement).disabled).toBe(true);
    expect(params().patches).toEqual(DEFAULT_PARAMS.patches);
  });

  it("drops the preview on the panel's reset", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure();
    act(() => rig.panels[0].onReset?.());
    expect(lastView()).toBeNull();
    expect((screen.getByRole("button", { name: "Accept" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("edits the photo's own patches from the chart while the preview is pending, not the measured ones", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure([50, 0, 0]);
    fireEvent.contextMenu(screen.getByRole("button", { name: "Patch 5" }));
    expect(params().patches).toEqual(DEFAULT_PARAMS.patches.filter((_, k) => k !== 4));
    expect(lastView()).toBeNull();
  });

  it("drops the preview when another photo opens", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure();
    act(() => rig.switchPhoto("photo-2"));
    expect(lastView()).toBeNull();
  });

  it("reuses the last accepted calibration on another photo", () => {
    open();
    const last: Params = { ...DEFAULT_PARAMS, colourSpace: "lab", patches: [{ source: [40, 1, 2], target: [45, 3, 4] }] };
    rig.settings.set("lastCalibration", last);
    fireEvent.click(calibrate());
    fireEvent.click(screen.getByRole("button", { name: "Reuse last calibration" }));
    expect(params()).toEqual(last);
    expect(rig.commits).toEqual(["Colour Look Up Table reuse calibration"]);
    expect(rig.details).toEqual(["1 patch"]);
  });

  it("previews with the measured XYZ, as upstream solves a pending calibration", async () => {
    open();
    fireEvent.click(calibrate());
    drawOverlay();
    await measure([50, 0, 0]);
    const p = previewParams(DEFAULT_PARAMS, {
      measuredLab: CHARTS[0].values.map(() => [50, 0, 0] as Vec3),
      referenceLab: CHARTS[0].values.map((v) => v.lab),
      asTarget: false,
      coloursOnly: false,
    });
    expect(lastView()?.[sceneKey("count")]).toBe(p.patches.length);
  });

  // With colours only, a look's targets take the chart's lightness, so the
  // raw XYZ measured no longer describes them: the preview solves from the
  // targets' Lab, as Accept's edit does.
  describe("the preview's solve, measuring a look", () => {
    const uniforms = (bag: Record<string, unknown> | null | undefined) =>
      Object.fromEntries(SCENE_UNIFORM_KEYS.map((key) => [key, bag?.[sceneKey(key)]]));

    async function previewWith(coloursOnly: boolean) {
      open();
      fireEvent.click(calibrate());
      fireEvent.click(screen.getByRole("switch", { name: "Measure as target" }));
      if (coloursOnly) fireEvent.click(screen.getByRole("switch", { name: "Measure only the colours, not the luminance" }));
      drawOverlay();
      await measure([50, 10, -10]);
      const measured = calibration().getState().pending?.measured;
      if (!measured) throw new Error("nothing pending");
      const p = previewParams(DEFAULT_PARAMS, {
        measuredLab: measured.map((m) => m.lab),
        referenceLab: CHARTS[0].values.map((v) => v.lab),
        asTarget: true,
        coloursOnly,
      });
      const withXyz = sceneBagPatch(p, { xyz: measured.map((m) => m.xyz), asTarget: true });
      return { view: uniforms(lastView()), withXyz: uniforms(withXyz), withoutXyz: uniforms(sceneBagPatch(p)) };
    }

    it("leaves the measured XYZ out with colours only", async () => {
      const { view, withXyz, withoutXyz } = await previewWith(true);
      expect(withXyz).not.toEqual(withoutXyz);
      expect(view).toEqual(withoutXyz);
    });

    it("solves from the measured XYZ otherwise", async () => {
      const { view, withXyz, withoutXyz } = await previewWith(false);
      expect(withXyz).not.toEqual(withoutXyz);
      expect(view).toEqual(withXyz);
    });
  });
});

describe("the chart box", () => {
  const corner = (root: HTMLElement, k: number) => {
    const handle = root.querySelector(`[data-corner="${k}"] [data-handle="dot"]`);
    if (!handle) throw new Error(`no corner ${k}`);
    return handle;
  };

  it("starts 10 px inside the view and draws a mark for every patch", () => {
    open();
    fireEvent.click(calibrate());
    const root = drawOverlay();
    expect(corner(root, 0).getAttribute("cx")).toBe("10");
    expect(corner(root, 2).getAttribute("cy")).toBe(String(VIEW_H - 10));
    expect(root.querySelectorAll("[data-patch]")).toHaveLength(CHARTS[0].patches);
  });

  it("draws the corners with core's dots, the one near the pointer lit under the move cursor", () => {
    open();
    fireEvent.click(calibrate());
    const root = drawOverlay();
    const surface = root.querySelector<HTMLElement>("[data-chart-surface]")!;
    expect(surface.style.cursor).toBe("var(--cursor-default)");
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 14, clientY: 12 });
    expect(corner(root, 0).getAttribute("data-hot")).toBe("true");
    expect(corner(root, 1).getAttribute("data-hot")).toBe("false");
    expect(surface.style.cursor).toBe("var(--cursor-crop-move)");
  });

  it("outlines the patches and the chart's axes with core's shapes, in no colour but the patches' own", () => {
    open();
    fireEvent.click(calibrate());
    const root = drawOverlay();
    const patches = [...root.querySelectorAll("[data-patch]")];
    for (const patch of patches) {
      const [outline] = patch.querySelectorAll('[data-handle="shape"]');
      expect(outline.getAttribute("data-closed")).toBe("true");
      expect(outline.getAttribute("d")).toMatch(/^M[^L]+(L[^L]+){3}Z$/);
    }
    const axes = root.querySelectorAll('svg > [data-handle="shape"]');
    expect([...axes].map((a) => a.getAttribute("data-closed"))).toEqual(["false", "false"]);
    const svg = root.querySelector("svg")!.cloneNode(true) as SVGElement;
    for (const dot of svg.querySelectorAll("[data-patch] > circle")) dot.remove();
    expect(svg.outerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });

  it("moves a corner by dragging and keeps the box in source UV", () => {
    open();
    fireEvent.click(calibrate());
    const root = drawOverlay();
    const surface = root.querySelector("[data-chart-surface]");
    if (!surface) throw new Error("no surface");
    fireEvent.pointerDown(surface, { button: 0, pointerId: 1, clientX: 12, clientY: 9 });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 62, clientY: 69 });
    fireEvent.pointerUp(surface, { pointerId: 1, clientX: 62, clientY: 69 });
    expect(corner(root, 0).getAttribute("cx")).toBe("60");
    const box = rig.settings.get("box") as { x: number; y: number }[];
    expect(box[0].x).toBeCloseTo(60 / VIEW_W, 9);
    expect(box[0].y).toBeCloseTo(70 / VIEW_H, 9);
    expect(box[1].x).toBeCloseTo((VIEW_W - 10) / VIEW_W, 9);
  });

  it("ignores a press away from the corners", () => {
    open();
    fireEvent.click(calibrate());
    const root = drawOverlay();
    const surface = root.querySelector("[data-chart-surface]");
    if (!surface) throw new Error("no surface");
    fireEvent.pointerDown(surface, { button: 0, pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 320, clientY: 220 });
    fireEvent.pointerUp(surface, { pointerId: 1, clientX: 320, clientY: 220 });
    expect(rig.settings.has("box")).toBe(false);
  });

  it("goes back to the view on double-click, forgetting the saved box", () => {
    rig = fakeApi(sceneBagPatch(DEFAULT_PARAMS));
    rig.settings.set("box", [
      { x: 0.2, y: 0.2 },
      { x: 0.8, y: 0.2 },
      { x: 0.8, y: 0.8 },
      { x: 0.2, y: 0.8 },
    ]);
    activate(rig.api);
    render(<ColourLutPanel />);
    fireEvent.click(calibrate());
    const root = drawOverlay();
    expect(corner(root, 0).getAttribute("cx")).toBe(String(0.2 * VIEW_W));
    const surface = root.querySelector("[data-chart-surface]");
    if (!surface) throw new Error("no surface");
    fireEvent.doubleClick(surface);
    expect(corner(root, 0).getAttribute("cx")).toBe("10");
    expect(rig.settings.get("box")).toBeNull();
  });
});
