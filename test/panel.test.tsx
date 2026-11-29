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

  it("explains its gestures in each cell's tooltip, with the patch's colour", () => {
    const title = screen.getByRole("button", { name: "Patch 1" }).getAttribute("title") ?? "";
    expect(title).toMatch(/^L 37\.99 {2}a 13\.56 {2}b 14\.06\n/);
    expect(title).toMatch(/double-click to reset, right-click to delete/);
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
    expect(rig.params()[sceneKey("active")]).toBe(1);
    expect(params().colourSpace).toBe("xyz");
  });

  it("show offsets in relative mode and Lab values in absolute", () => {
    const root = open(withScene([{ source: [50, 30, 40], target: [55, 6, 8] }]));
    expect(slider(root, "Lightness").value).toBeCloseTo(5, 10);
    expect(slider(root, "Saturation").value).toBeCloseTo(-40, 10);
    fireEvent.change(screen.getByRole("combobox", { name: "Target colour" }), { target: { value: "absolute" } });
    expect(slider(root, "Lightness").value).toBe(55);
    expect(slider(root, "Green-magenta offset").value).toBe(6);
    expect(slider(root, "Blue-yellow offset").value).toBe(8);
    expect(slider(root, "Saturation").value).toBe(10);
  });

  it("reset to the patch's own colour on double-click in either mode", () => {
    const root = open(withScene([{ source: [50, 30, 40], target: [55, 6, 8] }]));
    expect(slider(root, "Lightness").defaultValue).toBe(0);
    act(() => store().getState().setAbsolute(true));
    expect(slider(root, "Lightness").defaultValue).toBe(50);
    expect(slider(root, "Saturation").defaultValue).toBe(50);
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
    expect(slider(root, "Green-magenta offset").trackBackground).toMatch(/rgb\(0, 255, 51\).*rgb\(255, 0, 51\)/);
    expect(slider(root, "Blue-yellow offset").trackBackground).toMatch(/rgb\(0, 0, 255\).*rgb\(255, 255, 0\)/);
  });

  it("are gone with no patches left", () => {
    const root = open(withScene([]));
    expect(rig.sliders(root).map((s) => s.label)).toEqual(["Colour smoothness"]);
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
  });

  it("choose the exposure reference", () => {
    open();
    fireEvent.change(screen.getByRole("combobox", { name: "Exposure reference" }), { target: { value: "grey" } });
    expect(params().anchor).toBe("grey");
    expect(rig.commits).toEqual(["Colour Look Up Table exposure reference"]);
  });

  it("set the smoothness in percent, one undo step a drag", () => {
    const root = open();
    expect(slider(root, "Colour smoothness").value).toBe(0);
    act(() => slider(root, "Colour smoothness").onChange(20));
    act(() => slider(root, "Colour smoothness").onChange(30));
    act(() => slider(root, "Colour smoothness").onCommit?.());
    expect(params().smoothness).toBeCloseTo(0.3, 12);
    expect(rig.commits).toEqual(["Colour Look Up Table colour smoothness"]);
  });
});

describe("presets", () => {
  it("apply the look's patches in Lab as one undo step", () => {
    open();
    fireEvent.change(screen.getByRole("combobox", { name: "Colour Look Up Table preset" }), { target: { value: "velvia" } });
    expect(params()).toEqual(PRESETS.find((p) => p.id === "velvia")!.params);
    expect(params().colourSpace).toBe("lab");
    expect(rig.commits).toEqual(["Colour Look Up Table preset: Fuji Velvia emulation"]);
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
    const declared = rig.stages.flatMap((st) => [...st.uniforms.map((u) => u.key), ...(st.dataKeys ?? [])].map((key) => `${st.id}.${key}`));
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
