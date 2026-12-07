// The panel over the fake host: the chart and its gestures, the patch
// selector, the four sliders in both modes (each drag one undo step), the
// colour space, exposure reference and smoothness, the presets, the picker
// (sampling this stage's input, selecting the nearest patch, Shift+click
// placing the colour), the mask scope, and a photo edited with 1.0, whose
// keys no stage reads.

import * as React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { DEFAULT_PARAMS, XYZ_FROM_RGB, encodePerceptual, labFromXyz, linearSrgbFromLab, type Params, type Vec3 } from "../src/model";
import { ColourLutPanel } from "../src/Panel";
import { PRESETS } from "../src/presets";
import { SCENE_STAGE_ID, readSceneParams, sceneBagPatch, sceneKey } from "../src/scene-params";
import { store } from "../src/store";
import { VIEW_H, VIEW_W, fakeApi, type Rig } from "./support/fake-api";

let rig: Rig;

function open(initial: Params = DEFAULT_PARAMS): HTMLElement {
  rig = fakeApi(sceneBagPatch(initial));
  activate(rig.api);
  return render(<ColourLutPanel />).container;
}

const withScene = (patches: Params["patches"]): Params => ({ ...DEFAULT_PARAMS, patches });

const params = () => readSceneParams(rig.params());
const slider = (root: HTMLElement, label: string) => {
  const s = rig.sliders(root).find((p) => p.label === label);
  if (!s) throw new Error(`no slider ${label}`);
  return s;
};
const cells = () => screen.getAllByRole("button").filter((b) => b.getAttribute("aria-label")?.startsWith("Patch ") || b.getAttribute("aria-label") === "Empty cell");

/** A view of one scene-linear colour, as the float capture hands it over in
 *  `encoding`. */
function uniformFrame(lab: Vec3, encoding: "linear" | "perceptual") {
  const rgb = linearSrgbFromLab(lab).map((v) => (encoding === "linear" ? v : encodePerceptual(v)));
  const data = new Float32Array(VIEW_W * VIEW_H * 4);
  for (let i = 0; i < VIEW_W * VIEW_H; i++) data.set([rgb[0], rgb[1], rgb[2], 1], 4 * i);
  return { data, width: VIEW_W, height: VIEW_H };
}

afterEach(() => {
  cleanup();
  deactivate();
});

describe("the chart", () => {
  beforeEach(() => void open());

  it("draws 24 patches in a 6×4 grid, the first selected", () => {
    expect(cells()).toHaveLength(24);
    expect(screen.getByRole("button", { name: "Patch 1" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("selects a patch on click, and the sliders follow it", () => {
    fireEvent.click(screen.getByRole("button", { name: "Patch 7" }));
    expect(store().getState().patch).toBe(6);
    expect((screen.getByRole("combobox", { name: "Patch" }) as HTMLSelectElement).value).toBe("6");
  });

  it("resets a patch on double-click, as one undo step", () => {
    const moved = withScene(DEFAULT_PARAMS.patches.map((p, k) => (k === 2 ? { ...p, target: [10, 10, 10] as Vec3 } : p)));
    act(() => rig.replace(sceneBagPatch(moved)));
    expect(screen.getByRole("button", { name: "Patch 3" }).getAttribute("data-altered")).toBe("true");
    fireEvent.doubleClick(screen.getByRole("button", { name: "Patch 3" }));
    expect(params().patches[2].target).toEqual(params().patches[2].source);
    expect(rig.commits).toEqual(["Colour Look Up Table reset patch"]);
  });

  it("deletes a patch on right-click", () => {
    fireEvent.contextMenu(screen.getByRole("button", { name: "Patch 5" }));
    expect(params().patches).toHaveLength(23);
    expect(params().patches[4]).toEqual({ source: [...DEFAULT_PARAMS.patches[5].source], target: [...DEFAULT_PARAMS.patches[5].target] });
    expect(rig.commits).toEqual(["Colour Look Up Table delete patch"]);
    expect(screen.getAllByRole("button", { name: "Empty cell" })).toHaveLength(1);
  });

  it("switches to a 7×7 grid for more than 24 patches", () => {
    act(() => rig.replace(sceneBagPatch(PRESETS[1].params)));
    expect(cells()).toHaveLength(49);
  });

  it("lays the patches on the theme's ground", () => {
    expect(screen.getByRole("group", { name: "Patches" }).style.background).toBe("var(--color-surface-0)");
  });

  it("explains its gestures in each cell's tooltip, with the patch's colour", () => {
    const title = screen.getByRole("button", { name: "Patch 1" }).getAttribute("title") ?? "";
    expect(title).toMatch(/^L 37\.99 {2}a 13\.56 {2}b 14\.06\n/);
    expect(title).toMatch(/double-click or Backspace to reset, right-click or Delete to delete/);
  });

  it("is reached and used from the keyboard", () => {
    const moved = withScene(DEFAULT_PARAMS.patches.map((p, k) => (k === 2 ? { ...p, target: [10, 10, 10] as Vec3 } : p)));
    act(() => rig.replace(sceneBagPatch(moved)));
    for (const c of cells()) expect(c.tabIndex).toBe(0);
    fireEvent.keyDown(screen.getByRole("button", { name: "Patch 7" }), { key: "Enter" });
    expect(store().getState().patch).toBe(6);
    fireEvent.keyDown(screen.getByRole("button", { name: "Patch 8" }), { key: " " });
    expect(store().getState().patch).toBe(7);
    fireEvent.keyDown(screen.getByRole("button", { name: "Patch 3" }), { key: "Backspace" });
    expect(params().patches[2].target).toEqual(params().patches[2].source);
    fireEvent.keyDown(screen.getByRole("button", { name: "Patch 5" }), { key: "Delete" });
    expect(params().patches).toHaveLength(23);
    expect(rig.commits).toEqual(["Colour Look Up Table reset patch", "Colour Look Up Table delete patch"]);
  });

  it("keeps its bare keys from core's window shortcuts, which defer to keyboard-capture targets", () => {
    const moved = withScene(DEFAULT_PARAMS.patches.map((p, k) => (k === 2 ? { ...p, target: [10, 10, 10] as Vec3 } : p)));
    act(() => rig.replace(sceneBagPatch(moved)));
    const taken: string[] = [];
    // Core's photo.remove, panels.toggle and Space zoom listen on window in the
    // capture phase, and stand down for a target marked data-keyboard-capture.
    const core = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.dataset.keyboardCapture != null) return;
      if (["Delete", "Backspace", "Tab", " "].includes(e.key)) {
        e.preventDefault();
        taken.push(e.key);
      }
    };
    window.addEventListener("keydown", core, true);
    try {
      for (const c of cells()) expect(c.hasAttribute("data-keyboard-capture")).toBe(true);
      fireEvent.keyDown(screen.getByRole("button", { name: "Patch 3" }), { key: "Backspace" });
      expect(params().patches[2].target).toEqual(params().patches[2].source);
      fireEvent.keyDown(screen.getByRole("button", { name: "Patch 5" }), { key: "Delete" });
      expect(params().patches).toHaveLength(23);
      fireEvent.keyDown(screen.getByRole("button", { name: "Patch 8" }), { key: " " });
      expect(store().getState().patch).toBe(7);
      expect(fireEvent.keyDown(screen.getByRole("button", { name: "Patch 8" }), { key: "Tab" })).toBe(true);
      expect(taken).toEqual([]);
    } finally {
      window.removeEventListener("keydown", core, true);
    }
  });

  it("moves focus between cells with the arrow keys, row by row", () => {
    const cell = (n: number) => screen.getByRole("button", { name: `Patch ${n}` });
    cell(1).focus();
    fireEvent.keyDown(cell(1), { key: "ArrowRight" });
    expect(document.activeElement).toBe(cell(2));
    fireEvent.keyDown(cell(2), { key: "ArrowDown" });
    expect(document.activeElement).toBe(cell(8));
    fireEvent.keyDown(cell(8), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(cell(7));
    fireEvent.keyDown(cell(7), { key: "ArrowUp" });
    expect(document.activeElement).toBe(cell(1));
    fireEvent.keyDown(cell(1), { key: "ArrowUp" });
    fireEvent.keyDown(cell(1), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(cell(1));
    expect(store().getState().patch).toBe(0);
  });

  it("leaves a key core has already taken alone", () => {
    const cell = screen.getByRole("button", { name: "Patch 5" });
    const taken = new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true });
    taken.preventDefault();
    fireEvent(cell, taken);
    expect(params().patches).toHaveLength(24);
    expect(rig.commits).toEqual([]);
  });

  describe("core's Ctrl shortcuts from a focused cell", () => {
    // Core's window handler, in the capture phase: it runs a matched action
    // and marks the key taken. Its matches() leaves Ctrl+Z, Ctrl+Shift+C and
    // the like to a keyboard-capture target, as it would to a text field.
    let ran: string[];
    const core = (e: KeyboardEvent) => {
      const action = rig.api.keybindings.list().find((a) => rig.api.keybindings.matches(e as unknown as Parameters<typeof rig.api.keybindings.matches>[0], a.id));
      if (!action) return;
      ran.push(action.id);
      const dev = rig.api.stores.useDevelopStore.getState();
      if (action.id === "develop.undo") dev.undo();
      else if (action.id === "develop.redo") dev.redo();
      e.preventDefault();
    };
    beforeEach(() => {
      ran = [];
      window.addEventListener("keydown", core, true);
    });
    afterEach(() => window.removeEventListener("keydown", core, true));

    it("copies and pastes settings and opens Extensions, as with nothing focused", () => {
      const cell = screen.getByRole("button", { name: "Patch 4" });
      fireEvent.click(cell);
      cell.focus();
      fireEvent.keyDown(cell, { key: "C", code: "KeyC", ctrlKey: true, shiftKey: true });
      fireEvent.keyDown(cell, { key: "V", code: "KeyV", ctrlKey: true, shiftKey: true });
      fireEvent.keyDown(cell, { key: "X", code: "KeyX", ctrlKey: true, shiftKey: true });
      expect(ran).toEqual(["photo.copySettings", "photo.pasteSettings", "app.extensions"]);
    });

    it("runs a shortcut core already took on the cell once", () => {
      fireEvent.keyDown(screen.getByRole("button", { name: "Patch 4" }), { key: "b", code: "KeyB", ctrlKey: true });
      expect(ran).toEqual(["develop.colorAssessment"]);
    });

    it("hands core nothing for a combo no action has", () => {
      const heard: KeyboardEvent[] = [];
      const listen = (e: KeyboardEvent) => void heard.push(e);
      window.addEventListener("keydown", listen);
      fireEvent.keyDown(screen.getByRole("button", { name: "Patch 4" }), { key: "k", code: "KeyK", ctrlKey: true });
      window.removeEventListener("keydown", listen);
      expect(ran).toEqual([]);
      expect(heard).toHaveLength(1);
    });

    it("selects every photo with Ctrl+A, not the window's text", () => {
      // Core's select-all is no keybinding action: from Safelight 3.2.10 its
      // culling handler takes Ctrl+A from a keyboard-capture target too.
      const selected: string[] = [];
      const selectAll = (e: KeyboardEvent) => {
        if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "a") return;
        selected.push("all");
        e.preventDefault();
      };
      window.addEventListener("keydown", selectAll, true);
      const cell = screen.getByRole("button", { name: "Patch 4" });
      const browserSelectsText = fireEvent.keyDown(cell, { key: "a", code: "KeyA", ctrlKey: true });
      const onMac = fireEvent.keyDown(cell, { key: "A", code: "KeyA", metaKey: true });
      window.removeEventListener("keydown", selectAll, true);
      expect(selected).toEqual(["all", "all"]);
      expect(browserSelectsText).toBe(false);
      expect(onMac).toBe(false);
      expect(ran).toEqual([]);
    });

    it("hands the window no copy of a key; core takes every combo from the cell", () => {
      const copies: string[] = [];
      const dispatch = window.dispatchEvent.bind(window);
      window.dispatchEvent = (ev: Event) => {
        if (ev instanceof KeyboardEvent) copies.push(ev.key);
        return dispatch(ev);
      };
      const cell = screen.getByRole("button", { name: "Patch 4" });
      fireEvent.keyDown(cell, { key: "z", code: "KeyZ", ctrlKey: true });
      fireEvent.keyDown(cell, { key: "C", code: "KeyC", ctrlKey: true, shiftKey: true });
      fireEvent.keyDown(cell, { key: "a", code: "KeyA", ctrlKey: true });
      window.dispatchEvent = dispatch;
      expect(ran).toEqual(["develop.undo", "photo.copySettings"]);
      expect(copies).toEqual([]);
    });

    it("undoes with Ctrl+Z after a right-click delete leaves the cell focused", () => {
      const cell = screen.getByRole("button", { name: "Patch 7" });
      fireEvent.contextMenu(cell);
      cell.focus();
      fireEvent.keyDown(cell, { key: "z", code: "KeyZ", ctrlKey: true });
      expect(rig.historyMoves).toEqual(["undo"]);
    });

    it("redoes with Ctrl+Shift+Z and Ctrl+Y", () => {
      const cell = screen.getByRole("button", { name: "Patch 3" });
      fireEvent.keyDown(cell, { key: "Z", code: "KeyZ", ctrlKey: true, shiftKey: true });
      fireEvent.keyDown(cell, { key: "y", code: "KeyY", ctrlKey: true });
      expect(rig.historyMoves).toEqual(["redo", "redo"]);
    });

    it("follows a rebind, and moves the history once a press", () => {
      rig.bind("develop.undo", ["Ctrl+U"]);
      const cell = screen.getByRole("button", { name: "Patch 3" });
      fireEvent.keyDown(cell, { key: "z", code: "KeyZ", ctrlKey: true });
      expect(rig.historyMoves).toEqual([]);
      fireEvent.keyDown(cell, { key: "u", code: "KeyU", ctrlKey: true });
      expect(rig.historyMoves).toEqual(["undo"]);
    });

    it("leaves the cell's own keys and the patches alone", () => {
      fireEvent.keyDown(screen.getByRole("button", { name: "Patch 5" }), { key: "Delete", ctrlKey: true });
      expect(params().patches).toHaveLength(24);
      expect(rig.historyMoves).toEqual([]);
    });
  });
});

describe("the sliders", () => {
  it("move the selected patch's target from its colour, one undo step a drag", () => {
    const root = open();
    act(() => store().getState().setPatch(6));
    act(() => slider(root, "Lightness").onChange(4));
    act(() => slider(root, "Lightness").onChange(5));
    act(() => slider(root, "Lightness").onCommit?.());
    const t = params().patches[6].target;
    expect(t[0]).toBeCloseTo(DEFAULT_PARAMS.patches[6].source[0] + 5, 10);
    expect(rig.commits).toEqual(["Colour Look Up Table lightness"]);
    expect(rig.details).toEqual(["Patch 7"]);
    expect(rig.params()[sceneKey("active")]).toBe(1);
    expect(params().colourSpace).toBe("xyz");
  });

  it("show offsets in relative mode and Lab values in absolute", () => {
    const root = open(withScene([{ source: [50, 30, 40], target: [55, 6, 8] }]));
    expect(slider(root, "Lightness").value).toBeCloseTo(5, 10);
    expect(slider(root, "Saturation").value).toBeCloseTo(-40, 10);
    fireEvent.change(screen.getByRole("combobox", { name: "Target colour" }), { target: { value: "absolute" } });
    expect(slider(root, "Lightness").value).toBe(55);
    expect(slider(root, "Tint").value).toBe(6);
    expect(slider(root, "Blue-yellow").value).toBe(8);
    expect(slider(root, "Saturation").value).toBe(10);
  });

  it("show values snapped to their 0.1 step, never -0", () => {
    const root = open(withScene([{ source: [50, 30, 40], target: [53.23847, 30.0938, 39.9991] }]));
    for (const label of ["Lightness", "Tint", "Blue-yellow", "Saturation"]) expect(slider(root, label).step).toBe(0.1);
    expect(slider(root, "Lightness").value).toBe(3.2);
    expect(slider(root, "Tint").value).toBe(0.1);
    expect(Object.is(slider(root, "Blue-yellow").value, 0)).toBe(true);
    act(() => store().getState().setAbsolute(true));
    expect(slider(root, "Lightness").value).toBe(53.2);
    expect(slider(root, "Saturation").value).toBe(50.1);
  });

  it("fit core's value box with five characters below 100", () => {
    const root = open(withScene([{ source: [20, 10, -30], target: [37.89, 77.52, 6.07] }]));
    const shown = (v: number) => (v > 0 ? `+${v}` : String(v));
    expect(["Lightness", "Tint", "Blue-yellow"].map((label) => shown(slider(root, label).value))).toEqual(["+17.9", "+67.5", "+36.1"]);
  });

  it("store a typed value on the step the box shows", () => {
    const root = open(withScene([{ source: [50, 30, 40], target: [50, 30, 40] }]));
    act(() => slider(root, "Lightness").onChange(17.89));
    act(() => slider(root, "Lightness").onCommit?.());
    expect(params().patches[0].target[0]).toBeCloseTo(67.9, 10);
    expect(slider(root, "Lightness").value).toBe(17.9);
  });

  it("keep their labels to one line in core's label column", () => {
    const root = open();
    fireEvent.click(screen.getByRole("switch", { name: "Calibrate with a colour chart" }));
    const labels = rig.sliders(root).map((s) => s.label);
    expect(labels).toEqual(["Lightness", "Tint", "Blue-yellow", "Saturation", "Smoothness", "Patch scale"]);
    for (const label of labels) expect(label.length).toBeLessThanOrEqual(11);
  });

  it("sit together in one slider group", () => {
    open();
    const group = screen.getByText(/^Lightness /).closest("[data-gap]");
    expect(group?.getAttribute("data-gap")).toBe("2");
    expect(group && rig.sliders(group).map((s) => s.label)).toEqual(["Lightness", "Tint", "Blue-yellow", "Saturation"]);
  });

  it("carry their tooltips themselves, with no wrapper around them", () => {
    const root = open();
    const tips = {
      Lightness: /^The target's lightness/,
      Tint: /^The target's green-magenta/,
      "Blue-yellow": /^The target's blue-yellow/,
      Saturation: /^The target's saturation/,
      Smoothness: /^Smooths the colour mapping/,
    };
    for (const [label, tip] of Object.entries(tips)) {
      expect(slider(root, label).title).toMatch(tip);
      expect(screen.getByText(new RegExp(`^${label} `)).closest("[title]")).toBeNull();
    }
  });

  it("name the undo step after the short label", () => {
    const root = open();
    act(() => slider(root, "Tint").onChange(4));
    act(() => slider(root, "Tint").onCommit?.());
    expect(rig.commits).toEqual(["Colour Look Up Table tint"]);
  });

  it("reset to the patch's own colour on double-click in either mode", () => {
    const root = open(withScene([{ source: [50, 30, 40], target: [55, 6, 8] }]));
    expect(slider(root, "Lightness").defaultValue).toBe(0);
    act(() => store().getState().setAbsolute(true));
    expect(slider(root, "Lightness").defaultValue).toBe(50);
    expect(slider(root, "Saturation").defaultValue).toBe(50);
  });

  it("put each channel back exactly on the patch's colour on double-click in absolute mode", () => {
    const source: [number, number, number] = [65.7409, -7.6509, 23.2179];
    const root = open(withScene([{ source, target: [70, 2, 10] }]));
    act(() => store().getState().setAbsolute(true));
    for (const label of ["Lightness", "Tint", "Blue-yellow"]) {
      const s = slider(root, label);
      act(() => s.onChange(s.defaultValue ?? NaN));
      act(() => slider(root, label).onCommit?.());
    }
    expect(params().patches[0].target).toEqual(source);
  });

  it("set the patch's own chroma, unrounded, on a saturation double-click in absolute mode", () => {
    const source: [number, number, number] = [65.7409, -7.6509, 23.2179];
    const root = open(withScene([{ source, target: [65.7409, -15.3018, 46.4358] }]));
    act(() => store().getState().setAbsolute(true));
    const s = slider(root, "Saturation");
    act(() => s.onChange(s.defaultValue ?? NaN));
    const t = params().patches[0].target;
    expect(Math.hypot(t[1], t[2])).toBeCloseTo(Math.hypot(source[1], source[2]), 9);
  });

  it("scale saturation from the target the drag started with", () => {
    const root = open(withScene([{ source: [50, 30, 40], target: [55, 6, 8] }]));
    act(() => store().getState().setAbsolute(true));
    act(() => slider(root, "Saturation").onChange(0));
    act(() => slider(root, "Saturation").onChange(20));
    act(() => slider(root, "Saturation").onCommit?.());
    const t = params().patches[0].target;
    expect(t[1]).toBeCloseTo(12, 6);
    expect(t[2]).toBeCloseTo(16, 6);
    expect(rig.commits).toEqual(["Colour Look Up Table saturation"]);
  });

  it("paint darktable's green-magenta and blue-yellow tracks", () => {
    const root = open();
    expect(slider(root, "Tint").trackBackground).toMatch(/rgb\(0, 255, 51\).*rgb\(255, 0, 51\)/);
    expect(slider(root, "Blue-yellow").trackBackground).toMatch(/rgb\(0, 0, 255\).*rgb\(255, 255, 0\)/);
  });

  it("are gone with no patches left", () => {
    const root = open(withScene([]));
    expect(rig.sliders(root).map((s) => s.label)).toEqual(["Smoothness"]);
    expect(screen.queryByRole("combobox", { name: "Patch" })).toBeNull();
  });
});

describe("colour space, exposure reference and smoothness", () => {
  it("switch the colour space, the exposure reference showing only in XYZ", () => {
    open();
    const space = screen.getByRole("combobox", { name: "Colour space" }) as HTMLSelectElement;
    expect(space.value).toBe("xyz");
    expect(screen.getByRole("combobox", { name: "Exposure reference" })).toBeTruthy();
    fireEvent.change(space, { target: { value: "lab" } });
    expect(params().colourSpace).toBe("lab");
    expect(screen.queryByRole("combobox", { name: "Exposure reference" })).toBeNull();
    expect(rig.commits).toEqual(["Colour Look Up Table colour space"]);
    expect(rig.details).toEqual(["CIE Lab"]);
  });

  it("choose the exposure reference", () => {
    open();
    fireEvent.change(screen.getByRole("combobox", { name: "Exposure reference" }), { target: { value: "grey" } });
    expect(params().anchor).toBe("grey");
    expect(rig.commits).toEqual(["Colour Look Up Table exposure reference"]);
    expect(rig.details).toEqual(["Middle grey"]);
  });

  it("set the smoothness in percent, one undo step a drag", () => {
    const root = open();
    expect(slider(root, "Smoothness").value).toBe(0);
    act(() => slider(root, "Smoothness").onChange(20));
    act(() => slider(root, "Smoothness").onChange(30));
    act(() => slider(root, "Smoothness").onCommit?.());
    expect(params().smoothness).toBeCloseTo(0.3, 12);
    expect(rig.commits).toEqual(["Colour Look Up Table smoothness"]);
    expect(rig.details).toEqual(["30"]);
  });

  it("show the smoothness snapped to its 0.5 step", () => {
    const root = open({ ...DEFAULT_PARAMS, smoothness: 0.07 });
    expect(slider(root, "Smoothness").value).toBe(7);
  });

  it("store a typed smoothness on the step the box shows, within 0 to 100", () => {
    const root = open();
    act(() => slider(root, "Smoothness").onChange(33.3));
    expect(params().smoothness).toBe(0.335);
    expect(slider(root, "Smoothness").value).toBe(33.5);
    act(() => slider(root, "Smoothness").onChange(150));
    expect(params().smoothness).toBe(1);
    act(() => slider(root, "Smoothness").onChange(-4));
    expect(params().smoothness).toBe(0);
  });
});

describe("the layout", () => {
  it("insets its body as the core panels do in the dock, and not at all in a mask's card", () => {
    const root = open();
    expect((root.firstElementChild as HTMLElement).style.padding).toBe("12px");
    cleanup();
    rig.setMask("mask-1");
    const inMask = render(<ColourLutPanel />).container;
    expect((inMask.firstElementChild as HTMLElement).style.padding).toBe("");
  });

  it("gives the picker button the patch selector's height", () => {
    open();
    const row = screen.getByRole("button", { name: "Pick a colour" }).closest("[data-row]");
    expect(row?.contains(screen.getByRole("combobox", { name: "Patch" }))).toBe(true);
    expect(row?.getAttribute("data-align")).toBe("stretch");
  });

  it("sizes the patch row by the selector itself, with no line box under it", () => {
    open();
    const wrapper = screen.getByRole("combobox", { name: "Patch" }).parentElement as HTMLElement;
    expect(wrapper.style.flex).toMatch(/^1/);
    expect(wrapper.style.display).toBe("flex");
    expect(wrapper.style.minWidth).toBe("0px");
  });
});

describe("presets", () => {
  it("apply the look's patches in Lab as one undo step", () => {
    open();
    fireEvent.change(screen.getByRole("combobox", { name: "Colour Look Up Table preset" }), { target: { value: "velvia" } });
    expect(params()).toEqual(PRESETS.find((p) => p.id === "velvia")!.params);
    expect(params().colourSpace).toBe("lab");
    expect(rig.commits).toEqual(["Colour Look Up Table preset"]);
    expect(rig.details).toEqual(["Fuji Velvia emulation · 49 patches"]);
  });
});

describe("the picker", () => {
  const pressAt = async (point = { x: 12, y: 34 }) => {
    const tool = rig.pickDrag();
    if (!tool?.onPress) throw new Error("no pick-drag tool held");
    await act(async () => tool.onPress?.(point));
  };

  it("arms from its button and holds the pick-drag tool", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    expect(store().getState().picking).toBe(true);
    expect(rig.pickDrag()).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    expect(rig.pickDrag()).toBeNull();
  });

  it("reads this stage's input at the press and selects the nearest patch", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    rig.setFrame(uniformFrame([62, 36, 57], "perceptual"));
    await pressAt();
    expect(rig.captures.map((c) => c.options)).toEqual([
      { point: "stage-input", stage: SCENE_STAGE_ID, maxEdge: Infinity, space: { encoding: "perceptual", primaries: "rec709" } },
    ]);
    expect(store().getState().patch).toBe(6);
    const picked = store().getState().picked;
    expect(picked?.[0]).toBeCloseTo(62, 3);
    expect(picked?.[1]).toBeCloseTo(36, 3);
    expect(store().getState().picking).toBe(true);
    expect(rig.commits).toEqual([]);
  });

  it("averages the 5×5 pixels around the press, in linear light", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    const frame = uniformFrame([50, 0, 0], "perceptual");
    const lin = linearSrgbFromLab([50, 0, 0]);
    const doubled = lin.map((v) => encodePerceptual(2 * v));
    let bright = 0;
    for (let y = 32; y <= 36; y++)
      for (let x = 10; x <= 14; x++)
        if ((x + y) % 2 === 0) {
          frame.data.set([doubled[0], doubled[1], doubled[2]], 4 * (y * VIEW_W + x));
          bright++;
        }
    rig.setFrame(frame);
    await pressAt();
    const gain = 1 + bright / 25;
    const xyz = [0, 1, 2].map((r) => gain * (XYZ_FROM_RGB[3 * r] * lin[0] + XYZ_FROM_RGB[3 * r + 1] * lin[1] + XYZ_FROM_RGB[3 * r + 2] * lin[2]));
    expect(store().getState().picked?.[0]).toBeCloseTo(labFromXyz(xyz as unknown as Vec3)[0], 3);
  });

  it("reads the scene with this stage off where the host has no stage-input point", async () => {
    open();
    rig.setCapturePoints(undefined);
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    rig.setFrame(uniformFrame([62, 36, 57], "perceptual"));
    await pressAt();
    expect(rig.captures.map((c) => c.options)).toEqual([
      { point: "scene", paramBag: { [sceneKey("active")]: 0 }, maxEdge: Infinity, space: { encoding: "perceptual", primaries: "rec709" } },
    ]);
    expect(store().getState().picked?.[0]).toBeCloseTo(62, 3);
  });

  it("puts the picked colour on a patch with Shift+click", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    rig.setFrame(uniformFrame([44, 12, -8], "perceptual"));
    await pressAt();
    fireEvent.click(screen.getByRole("button", { name: "Patch 10" }), { shiftKey: true });
    const patch = params().patches[9];
    expect(patch.source[0]).toBeCloseTo(44, 3);
    expect(patch.target).toEqual(patch.source);
    expect(store().getState().patch).toBe(9);
    expect(rig.commits).toEqual(["Colour Look Up Table picked patch"]);
  });

  it("drops a pick that lands after another photo opened", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    rig.setFrame(uniformFrame([50, 0, 0], "perceptual"));
    const tool = rig.pickDrag();
    await act(async () => {
      const done = tool?.onPress?.({ x: 1, y: 1 });
      rig.switchPhoto("photo-2");
      await done;
    });
    expect(store().getState().picked).toBeNull();
  });

  it("turns off when another tool takes the canvas", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Pick a colour" }));
    act(() => rig.releasePickDrag());
    expect(store().getState().picking).toBe(false);
  });

  it("is hidden in a mask's panel, where Shift+click places nothing", () => {
    rig = fakeApi(sceneBagPatch(DEFAULT_PARAMS));
    activate(rig.api);
    rig.setMask("mask-1");
    render(<ColourLutPanel />);
    expect(screen.queryByRole("button", { name: "Pick a colour" })).toBeNull();
    act(() => store().getState().setPicked([44, 12, -8]));
    fireEvent.click(screen.getByRole("button", { name: "Patch 10" }), { shiftKey: true });
    expect(rig.commits).toEqual([]);
  });
});

describe("a photo edited with 1.0", () => {
  // 1.0's keys, as it wrote them: a moved patch under its own stage's id.
  const OLD = "colour-look-up-table.lab";
  const oldBag: Record<string, unknown> = {
    [`${OLD}.active`]: 1,
    [`${OLD}.count`]: 1,
    [`${OLD}.spline`]: [50, 30, 40, 0, 0, 0, ...new Array<number>(294).fill(0)],
    [`${OLD}.affine`]: [5, 1, 0, 0, -24, 0, 1, 0, -32, 0, 0, 1],
    [`${OLD}.target`]: [55, 6, 8, ...new Array<number>(145).fill(0)],
  };

  it("reads and renders as the defaults, and edits the scene-referred stage, leaving 1.0's keys alone", () => {
    rig = fakeApi(oldBag);
    activate(rig.api);
    const root = render(<ColourLutPanel />).container;
    const declared = rig.stages.flatMap((st) => [...st.uniforms.map((u) => u.key), ...(st.dataKeys ?? []).map((k) => (typeof k === "string" ? k : k.key))].map((key) => `${st.id}.${key}`));
    for (const key of Object.keys(oldBag)) expect(declared).not.toContain(key);
    const active = rig.stages[0].uniforms.find((u) => u.key === "active");
    expect([active?.default, rig.stages[0].dormantWhen]).toEqual([0, { active: 0 }]);
    expect(params()).toEqual(DEFAULT_PARAMS);
    expect(cells()).toHaveLength(24);
    expect(screen.getByRole("combobox", { name: "Colour space" })).toBeTruthy();
    act(() => store().getState().setPatch(6));
    act(() => slider(root, "Lightness").onChange(5));
    act(() => slider(root, "Lightness").onCommit?.());
    expect(params().patches[6].target[0]).toBeCloseTo(DEFAULT_PARAMS.patches[6].source[0] + 5, 10);
    expect(rig.params()[sceneKey("active")]).toBe(1);
    for (const [key, value] of Object.entries(oldBag)) expect(rig.params()[key]).toEqual(value);
    expect(screen.queryByRole("combobox", { name: "Version" })).toBeNull();
  });
});
