// The patch chart, as darktable draws it (checker_draw): 6×4 cells up to 24
// patches, 7×7 past, each filled with its source colour on a dark ground. A
// patch whose target has moved gets a light outline with a dark one inside;
// the selected patch a ring, black on light patches. Click selects, double-
// click resets the patch, right-click deletes it, and Shift+click with the
// picker on puts the picked colour there, as a new patch from an empty cell.
// Each cell is a tab stop: Enter or Space selects (with Shift, places the
// picked colour), Backspace resets, Delete deletes, and the arrows move to the
// neighbouring cell. Core's Ctrl shortcuts still work from a focused cell.

import { displayFromLab, type Params, type Vec3 } from "./model";
import { deletePatch, gridSize, isAltered, placePicked, resetPatch } from "./patches";
import { React, api } from "./rt";

export interface GridProps {
  /** The patches drawn. */
  params: Params;
  /** The patches a gesture changes, when they aren't the ones drawn: the
   *  photo's own while a calibration preview is drawn (upstream's
   *  checker_button_press edits the committed params). */
  edits?: Params;
  selected: number;
  /** The picker's colour while it is on; Shift+click places it. */
  picked: Vec3 | null;
  onSelect(patch: number): void;
  /** A finished edit: the new params and the undo step's name. */
  onEdit(next: Params, what: string): void;
}

const css = (lab: Vec3): string => {
  const rgb = displayFromLab(lab).map((v) => Math.round(255 * Math.min(1, Math.max(0, v))));
  return `rgb(${rgb.join(", ")})`;
};

const fixed = (v: number) => v.toFixed(2);

export const CELL_HELP =
  "Patches with an outline have been moved. Click or Enter to select, double-click or Backspace to reset, right-click or Delete to delete; with the picker on, Shift+click or Shift+Enter puts the picked colour here.";

/** An arrow key's move on the grid, in columns and rows. */
const ARROW_STEPS: Partial<Record<string, [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Ctrl+A or Cmd+A. Core's select-all (every photo shown) is no keybinding
 *  action, so keybindings.list can't name it, and it stands down for an
 *  editable target, which a keyboard-capture cell counts as. */
const isSelectAll = (e: KeyboardEvent): boolean =>
  (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key.toLowerCase() === "a" || e.code === "KeyA");

/** Hands core a Ctrl combo it left to the cell. Core treats a keyboard-capture
 *  target as a text field, which keeps its own copy, paste, cut, undo, redo
 *  and select-all (typesIntoField), though a cell has no text. The key goes
 *  to the window as a copy no element dispatched, which core's shortcuts
 *  read as a key with nothing focused, and only when an action takes the
 *  copy and none took the key itself, so nothing runs twice. Select-all
 *  always goes: the cell has no text for the browser's own to select. */
function forwardToCore(e: KeyboardEvent): boolean {
  const copy = new KeyboardEvent(e.type, {
    key: e.key,
    code: e.code,
    location: e.location,
    repeat: e.repeat,
    ctrlKey: e.ctrlKey,
    shiftKey: e.shiftKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
    modifierAltGraph: e.getModifierState("AltGraph"),
    bubbles: true,
    cancelable: true,
  });
  const ids = api.keybindings
    .list()
    .filter((a) => a.kind !== "wheel" && a.combo !== "")
    .map((a) => a.id);
  if (!isSelectAll(e) && !ids.some((id) => api.keybindings.matches(copy, id) && !api.keybindings.matches(e, id))) return false;
  window.dispatchEvent(copy);
  return true;
}

export function PatchGrid({ params, edits = params, selected, picked, onSelect, onEdit }: GridProps) {
  const count = params.patches.length;
  const { cols, rows } = gridSize(count);

  const moveFocus = (from: HTMLElement, k: number, [dx, dy]: [number, number]) => {
    const col = (k % cols) + dx;
    const row = Math.floor(k / cols) + dy;
    if (col < 0 || col >= cols || row < 0 || row >= rows) return;
    const next = from.parentElement?.children[row * cols + col];
    if (next instanceof HTMLElement) next.focus();
  };

  const cell = (k: number) => {
    const patch = k < count ? params.patches[k] : null;
    const tip = patch ? `L ${fixed(patch.source[0])}  a ${fixed(patch.source[1])}  b ${fixed(patch.source[2])}\n${CELL_HELP}` : CELL_HELP;
    const press = (shift: boolean) => {
      if (shift && picked) {
        const placed = placePicked(edits, k, picked);
        if (!placed) return;
        onSelect(placed.index);
        onEdit(placed.params, "picked patch");
        return;
      }
      if (count > 0) onSelect(Math.min(k, count - 1));
    };
    const reset = () => {
      if (k < edits.patches.length) onEdit(resetPatch(edits, k), "reset patch");
    };
    const remove = () => {
      if (k < edits.patches.length) onEdit(deletePatch(edits, k), "delete patch");
    };
    const onContextMenu = (e: React.MouseEvent) => {
      e.preventDefault();
      remove();
    };
    // Core's window shortcuts see the key first, in the capture phase; one it
    // acted on anyway (Escape ending a tool) isn't ours.
    const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.defaultPrevented) return;
      if (e.ctrlKey || e.metaKey) {
        if (forwardToCore(e.nativeEvent)) e.preventDefault();
        return;
      }
      if (e.altKey) return;
      const step = ARROW_STEPS[e.key];
      if (step) moveFocus(e.currentTarget, k, step);
      else if (e.key === "Enter" || e.key === " ") press(e.shiftKey);
      else if (e.key === "Backspace") reset();
      else if (e.key === "Delete") remove();
      else return;
      e.preventDefault();
    };
    const altered = patch !== null && isAltered(patch);
    const ring = patch && k === selected ? (patch.source[0] > 80 ? "#000" : "#fff") : null;
    return (
      <div
        key={k}
        role="button"
        aria-label={patch ? `Patch ${k + 1}` : "Empty cell"}
        aria-pressed={patch ? k === selected : undefined}
        data-altered={altered ? "true" : undefined}
        title={tip}
        tabIndex={0}
        // Core's window shortcuts (Delete and Backspace removing the photo,
        // Tab hiding the panels, Space zooming) stand down for this target.
        data-keyboard-capture=""
        onClick={(e) => press(e.shiftKey)}
        onDoubleClick={reset}
        onContextMenu={onContextMenu}
        onKeyDown={onKeyDown}
        style={{
          position: "relative",
          background: patch ? css(patch.source) : "transparent",
          boxShadow: altered ? "inset 0 0 0 2px rgb(204, 204, 204), inset 0 0 0 3px rgb(51, 51, 51)" : undefined,
          cursor: "pointer",
        }}
      >
        {ring ? (
          <div style={{ position: "absolute", inset: 4, border: `2px solid ${ring}`, pointerEvents: "none" }} />
        ) : null}
      </div>
    );
  };

  return (
    <div
      role="group"
      aria-label="Patches"
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        gap: 1,
        aspectRatio: `${cols} / ${rows}`,
        background: api.ui.tokens.surface0,
        padding: 1,
      }}
    >
      {Array.from({ length: cols * rows }, (_, k) => cell(k))}
    </div>
  );
}
