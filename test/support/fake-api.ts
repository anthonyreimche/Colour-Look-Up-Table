// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The photo's edit is a param bag in a zustand store, so a panel re-renders
// when it changes. Reads fall back to the defaults of the registered stages'
// uniforms, as Safelight's do. Core's Slider is a stub that keeps the props it
// was last drawn with, so a test can drive a drag and its release. The UI kit
// pieces the panel uses are plain DOM (a <label>, a <select>, buttons), so
// Testing Library can drive them. The develop store holds the same bag, with
// what the header's reset and the picker use. `getParams` reads the bag as it
// is now, as the host's does, which a drag faster than React's renders
// relies on. Its undo and redo are recorded, and keybindings.matches reads
// a few of core's default combos (or a rebind) the way core 3.2.9 does,
// leaving a keyboard-capture target its bare keys and taking its Ctrl combos;
// keybindings.list lists those actions. A test can open the panel as a
// mask's (`maskId`), press the
// pick-drag tool the extension holds, and say what a float capture reads.

import * as React from "react";
import { create } from "zustand";
import type {
  ButtonProps,
  CanvasTool,
  CapturePoint,
  DevelopOverlayState,
  DevelopParams,
  FieldProps,
  FloatFrame,
  HandleDotProps,
  HandleShapeProps,
  LiveFloatCaptureOptions,
  PanelContribution,
  ParamScope,
  PickDragTool,
  ProcessingStageContribution,
  RowProps,
  SafelightAPI,
  SectionProps,
  SelectProps,
  SliderProps,
  StackProps,
  TextProps,
  ToggleProps,
  UITokens,
} from "../../src/safelight";
import { EXT_ID as EXTENSION_ID } from "../../src/scene-params";

/** The members of SafelightAPI this fake implements, typed against the real thing. */
type FakeMembers = Pick<SafelightAPI, "version" | "extensionId" | "react" | "registerPanel" | "registerProcessingStage" | "unregisterProcessingStage"> & {
  components: Pick<SafelightAPI["components"], "Slider" | "PickerIcon">;
  develop: Pick<
    SafelightAPI["develop"],
    | "useParamScope"
    | "setPickDrag"
    | "usePickDragHeld"
    | "captureFloatFrame"
    | "capturePoints"
    | "setViewValues"
    | "setCanvasTool"
    | "useCanvasToolHeld"
    | "useDevelopOverlay"
    | "framePoint"
    | "HandleDot"
    | "HandleShape"
  >;
  ui: Pick<SafelightAPI["ui"], "Button" | "Field" | "Row" | "Select" | "Stack" | "Text" | "Toggle" | "Section" | "tokens">;
  stores: Pick<SafelightAPI["stores"], "create" | "useDevelopStore">;
  settings: Pick<SafelightAPI["settings"], "get" | "set">;
  cursors: Pick<SafelightAPI["cursors"], "resolve">;
  keybindings: Pick<SafelightAPI["keybindings"], "matches" | "list">;
  i18n: SafelightAPI["i18n"];
};

export interface Capture {
  params: DevelopParams;
  options: LiveFloatCaptureOptions | undefined;
}

/** The fake view: the image fills a VIEW_W × VIEW_H canvas, and source UV maps
 *  straight onto it. */
export const VIEW_W = 600;
export const VIEW_H = 400;

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  /** The photo's param bag, by qualified key, without defaults. */
  params(): Readonly<Record<string, unknown>>;
  /** The labels of the undo steps the extension made, in order. */
  commits: string[];
  /** The detail each undo step gave, in step with `commits`. */
  details: (string | undefined)[];
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  /** The stage ids unregistered, in order. */
  unregistered: string[];
  /** Replaces the photo's bag from outside the panel, as an undo would. */
  replace(params: Record<string, unknown>): void;
  /** Panels drawn from now on edit this mask's scope (null: the photo's). */
  setMask(maskId: string | null): void;
  /** The pick-drag tool the extension holds, or null. */
  pickDrag(): PickDragTool | null;
  /** Another tool takes the canvas: the held pick-drag tool is let go. */
  releasePickDrag(): void;
  /** Another photo opens. */
  switchPhoto(id: string): void;
  /** What captureFloatFrame answers (RGBA floats, VIEW_W × VIEW_H unless
   *  given), and what it was asked. */
  setFrame(frame: Omit<FloatFrame, "space" | "point"> | null): void;
  captures: Capture[];
  /** The capture points the host takes; undefined as on Safelight 3.2.8. */
  setCapturePoints(points: readonly CapturePoint[] | undefined): void;
  /** Every setViewValues call, in order. */
  viewValues: (Record<string, unknown> | null)[];
  /** The canvas tool the extension holds, or null. */
  canvasTool(): CanvasTool | null;
  /** Another tool takes the canvas. */
  releaseCanvasTool(): void;
  /** The extension's stored settings. */
  settings: Map<string, unknown>;
  /** Every undo and redo of the develop store, in order. */
  historyMoves: ("undo" | "redo")[];
  /** Rebinds an action, as Preferences ▸ Shortcuts would. */
  bind(actionId: string, combos: string[]): void;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

/** The combo a keydown gives, in core's grammar, as on a US layout. */
const comboOf = (e: KeyboardEvent): string =>
  [e.ctrlKey || e.metaKey ? "Ctrl" : "", e.shiftKey ? "Shift" : "", e.altKey ? "Alt" : "", e.key.length === 1 ? e.key.toUpperCase() : e.key]
    .filter(Boolean)
    .join("+");

export function fakeApi(
  initial: Record<string, unknown> = {},
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const commits: string[] = [];
  const details: (string | undefined)[] = [];
  const defaults = new Map<string, unknown>();
  const photo = create<{ params: Record<string, unknown>; photoId: string }>()(() => ({ params: { ...initial }, photoId: "photo-1" }));
  const sliderProps = new Map<number, SliderProps>();
  const unregistered: string[] = [];
  const pick = create<{ held: PickDragTool | null }>()(() => ({ held: null }));
  let frame: Omit<FloatFrame, "space" | "point"> | null = null;
  let capturePoints: readonly CapturePoint[] | undefined = ["pre-output", "output", "scene", "decode", "mask", "stage-input"];
  const captures: Capture[] = [];
  const viewValues: (Record<string, unknown> | null)[] = [];
  const settings = new Map<string, unknown>();
  const canvas = create<{ tool: CanvasTool | null }>()(() => ({ tool: null }));
  const historyMoves: ("undo" | "redo")[] = [];
  const bindings = new Map<string, string[]>([
    ["develop.undo", ["Ctrl+Z"]],
    ["develop.redo", ["Ctrl+Shift+Z", "Ctrl+Y"]],
    ["develop.colorAssessment", ["Ctrl+B"]],
    ["photo.copySettings", ["Ctrl+Shift+C"]],
    ["photo.pasteSettings", ["Ctrl+Shift+V"]],
    ["app.extensions", ["Ctrl+Shift+X"]],
  ]);
  const overlayState: DevelopOverlayState = {
    rect: { x: 0, y: 0, w: VIEW_W, h: VIEW_H },
    imageRect: { x: 0, y: 0, w: VIEW_W, h: VIEW_H },
    nonce: 1,
    toScreen: (u, v) => ({ x: u * VIEW_W, y: v * VIEW_H }),
    toImage: (x, y) => ({ x: x / VIEW_W, y: y / VIEW_H }),
    radiusToScreen: (r) => r * VIEW_H,
    radiusToImage: (px) => px / VIEW_H,
    region: { x: 0, y: 0, width: 1, height: 1 },
    imageAspect: VIEW_W / VIEW_H,
    zoomScale: 1,
  };
  let maskId: string | null = null;
  let nextSlider = 0;

  const setBag = (patch: Record<string, unknown>) =>
    photo.setState((s) => {
      const next = { ...s.params, ...patch };
      for (const [key, value] of Object.entries(patch)) if (value === undefined) delete next[key];
      return { params: next };
    });

  function useParamScope(): ParamScope {
    const params = photo((s) => s.params);
    return {
      maskId,
      getParam: (key) => (key in params ? params[key] : defaults.get(key)),
      getParams: () => photo.getState().params,
      setParams: setBag,
      commit: (label, options) => {
        commits.push(label);
        details.push(options?.detail);
      },
    };
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.label} ${props.value}`);
  }

  // The develop state the extension reads, over the same bag.
  const developParams = {} as DevelopParams;
  const developState = () => ({
    photoId: photo.getState().photoId,
    params: developParams,
    previewParams: null,
    paramBag: photo.getState().params,
    setDynParams: setBag,
    commitEdit: async (label: string) => void commits.push(label),
    undo: () => void historyMoves.push("undo"),
    redo: () => void historyMoves.push("redo"),
  });
  type DevelopState = ReturnType<typeof developState>;
  const developStore = {
    getState: developState,
    subscribe: (listener: (state: DevelopState, prev: DevelopState) => void) => {
      let prev = developState();
      return photo.subscribe(() => {
        const next = developState();
        listener(next, prev);
        prev = next;
      });
    },
  };

  const members: FakeMembers = {
    version: 1,
    extensionId: EXTENSION_ID,
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerProcessingStage: (c) => {
      stages.push(c);
      for (const u of c.uniforms) defaults.set(`${c.id}.${u.key}`, u.default);
    },
    unregisterProcessingStage: (id) => void unregistered.push(id),
    components: { Slider, PickerIcon: () => React.createElement("i", { "data-icon": "picker" }) },
    develop: {
      useParamScope,
      setPickDrag: (tool) => pick.setState({ held: tool }),
      usePickDragHeld: () => pick((s) => s.held !== null),
      captureFloatFrame: async (params, options) => {
        captures.push({ params, options });
        if (!frame) return null;
        return {
          ...frame,
          data: frame.data.slice(),
          space: options?.space ?? { encoding: "linear", primaries: "rec709" },
          point: options?.point ?? "pre-output",
        };
      },
      // Typed as always present; Safelight 3.2.8 has none, which a test sets.
      get capturePoints() {
        return capturePoints as readonly CapturePoint[];
      },
      setViewValues: (values) => void viewValues.push(values),
      setCanvasTool: (tool) => canvas.setState({ tool }),
      useCanvasToolHeld: () => canvas((s) => s.tool !== null),
      useDevelopOverlay: () => overlayState,
      framePoint: (_el, clientX, clientY) => ({ x: clientX, y: clientY }),
      HandleDot,
      HandleShape,
    },
    ui: ui as unknown as FakeMembers["ui"],
    stores: { create, useDevelopStore: developStore as unknown as SafelightAPI["stores"]["useDevelopStore"] },
    settings: {
      get: <T,>(key: string, fallback: T): T => (settings.has(key) ? (settings.get(key) as T) : fallback),
      set: (key, value) => void settings.set(key, value),
    },
    cursors: { resolve: (token) => `var(--cursor-${token})` },
    keybindings: {
      matches: (ev, actionId) => {
        if (!(ev instanceof KeyboardEvent)) return false;
        // Core's typesIntoField (3.2.9): a keyboard-capture target that takes
        // no text keeps only its bare keys; its Ctrl combos are the app's.
        const t = ev.target;
        if (t instanceof HTMLElement && t.dataset.keyboardCapture != null && !(ev.ctrlKey || ev.metaKey)) return false;
        return bindings.get(actionId)?.includes(comboOf(ev)) ?? false;
      },
      list: () =>
        Array.from(bindings, ([id, combos]) => ({ id, label: id, category: "General" as const, combo: combos[0] ?? "", kind: "press" as const })),
    },
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
  };

  return {
    api: strict(members, "api") as unknown as SafelightAPI,
    panels,
    stages,
    params: () => photo.getState().params,
    commits,
    details,
    unregistered,
    replace: (params) => photo.setState({ params: { ...params } }),
    setMask: (id) => void (maskId = id),
    pickDrag: () => pick.getState().held,
    releasePickDrag: () => pick.setState({ held: null }),
    switchPhoto: (id) => photo.setState({ photoId: id }),
    setFrame: (next) => void (frame = next),
    captures,
    setCapturePoints: (points) => void (capturePoints = points),
    viewValues,
    canvasTool: () => canvas.getState().tool,
    releaseCanvasTool: () => canvas.setState({ tool: null }),
    settings,
    historyMoves,
    bind: (actionId, combos) => void bindings.set(actionId, combos),
    asked,
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
  };
}

const e = React.createElement;

const tokens: UITokens = {
  surface0: "var(--color-surface-0)",
  surface1: "var(--color-surface-1)",
  surface2: "var(--color-surface-2)",
  surface3: "var(--color-surface-3)",
  surface4: "var(--color-surface-4)",
  border: "var(--color-border)",
  borderSubtle: "var(--color-border-subtle)",
  textPrimary: "var(--color-text-primary)",
  textSecondary: "var(--color-text-secondary)",
  textMuted: "var(--color-text-muted)",
  accent: "var(--color-accent)",
  accentHover: "var(--color-accent-hover)",
  sliderFill: "var(--color-slider-fill)",
  rating: "var(--color-rating)",
  labelRed: "var(--color-label-red)",
  labelYellow: "var(--color-label-yellow)",
  labelGreen: "var(--color-label-green)",
  labelBlue: "var(--color-label-blue)",
  labelPurple: "var(--color-label-purple)",
  white: "var(--color-white)",
  fontMono: "var(--font-mono)",
  fontCode: "var(--font-code)",
  text2xs: "var(--sl-text-2xs)",
  textXs: "var(--sl-text-xs)",
  textSm: "var(--sl-text-sm)",
  headingCase: "var(--sl-heading-case)",
  headingTracking: "var(--sl-heading-tracking)",
  shadowMenu: "var(--shadow-menu)",
  shadowOverlay: "var(--shadow-overlay)",
  scrim: "var(--color-scrim)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
  rowSelected: "var(--sl-row-selected)",
};

/** Core's dot and outline as plain marks that keep what they were given; the
 *  chart draws them as marks only, its surface taking the pointer. */
const handleData = (kind: string, { hot, selected }: Pick<HandleDotProps, "hot" | "selected">) => ({
  "data-handle": kind,
  "data-hot": String(hot === true),
  "data-selected": String(selected === true),
  "pointer-events": "none",
});
const HandleDot = ({ at, hot, selected }: HandleDotProps) => e("circle", { cx: at.x, cy: at.y, ...handleData("dot", { hot, selected }) });
const HandleShape = ({ points, closed, filled, hot, selected }: HandleShapeProps) =>
  e("path", {
    d: points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ") + (closed ? " Z" : ""),
    "data-closed": String(closed === true),
    "data-filled": String(filled === true),
    ...handleData("shape", { hot, selected }),
  });

const ui = {
  Button: ({ active, size: _size, variant: _variant, full: _full, ...rest }: ButtonProps) =>
    e("button", { ...rest, "data-active": active ? "true" : "false" }),
  Field: (props: FieldProps) => e("label", { title: props.title }, props.label, props.children),
  Row: (props: RowProps) =>
    e(
      "div",
      { "data-row": "", "data-align": props.align, "data-justify": props.justify, "data-wrap": props.wrap ? "true" : undefined },
      props.children,
    ),
  Select: (props: SelectProps) =>
    e(
      "select",
      {
        "aria-label": props.ariaLabel,
        title: props.title,
        value: props.value,
        onChange: (ev: React.ChangeEvent<HTMLSelectElement>) => props.onChange(ev.target.value),
      },
      props.placeholder !== undefined ? e("option", { value: "" }, props.placeholder) : null,
      ...(props.options ?? []).map((o) => e("option", { key: o.value, value: o.value }, o.label)),
    ),
  Stack: (props: StackProps) => e("div", { "data-gap": props.gap, style: props.style }, props.children),
  Text: (props: TextProps) =>
    e("span", { "data-kit-text": props.size ?? "sm", "data-tone": props.tone ?? "primary", title: props.title }, props.children),
  Toggle: (props: ToggleProps) =>
    e("input", {
      type: "checkbox",
      role: "switch",
      "aria-label": props.ariaLabel ?? (typeof props.label === "string" ? props.label : undefined),
      title: props.title,
      checked: props.checked,
      onChange: (ev: React.ChangeEvent<HTMLInputElement>) => props.onChange(ev.target.checked),
    }),
  Section: (props: SectionProps) =>
    e("section", null, e("header", null, e("span", { title: props.titleTip }, props.title), props.right), props.children),
  tokens,
};

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
