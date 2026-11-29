// The chart box over the photo while calibration is on (upstream's
// gui_post_expose, mouse_moved, button_pressed and button_released). The
// panel's switch holds the canvas with it, zoom and pan still reaching the
// photo; Escape or another tool taking the canvas turns calibration off.
//
// Four corner handles, a ring with a dot, take the chart's corners; a press
// within 15 px of one drags it (and any other as close), and the release keeps
// the box in the settings, in source UV. Double-click puts the box back at
// the view, 10 px in. The chart square is mapped onto the box by a
// homography: its two axes, and each patch as a square outlined in black and
// white with its reference colour as a dot in the middle, crossed once where
// the last measurement read it more than 2.3 ΔE away and twice past 4.6.

import { calibration, setBox, setLayout, setOpen } from "./calibration";
import { chartAt } from "./charts";
import { applyHomography, type Point } from "./homography";
import { boxHomographies, defaultBox, patchOutlines, type Quad } from "./measure";
import { displayFromLab, type Vec3 } from "./model";
import { React, api } from "./rt";
import type { OverlayRect } from "./safelight";

/** How near a press must be to take a corner, in screen pixels. */
const GRAB_PX = 15;
const DELTA_E_ONE_CROSS = 2.3;
const DELTA_E_TWO_CROSSES = 4.6;

/** The canvas tool calibration holds. */
export function holdChartTool(): void {
  api.develop.setCanvasTool({ overlay: ChartOverlay, zoomable: true, onEscape: () => setOpen(false) });
}

export function releaseChartTool(): void {
  api.develop.setCanvasTool(null);
}

const round = (v: number): number => Math.round(v * 100) / 100;

const css = (lab: Vec3): string => {
  const rgb = displayFromLab(lab).map((v) => Math.round(255 * Math.min(1, Math.max(0, v))));
  return `rgb(${rgb.join(", ")})`;
};

const nearCorners = (box: Quad, p: Point): boolean[] => box.map((c) => Math.hypot(p.x - c.x, p.y - c.y) < GRAB_PX);

interface Drag {
  pointerId: number;
  from: Point;
  start: Quad;
  active: readonly boolean[];
}

function moved(drag: Drag, to: Point): Quad {
  const dx = to.x - drag.from.x;
  const dy = to.y - drag.from.y;
  const [a, b, c, d] = drag.start.map((p, k) => (drag.active[k] ? { x: p.x + dx, y: p.y + dy } : p));
  return [a, b, c, d];
}

/** Black under white, as upstream strokes the patches and axes. */
function Stroked({ points, closed }: { points: readonly Point[]; closed?: boolean }) {
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${round(p.x)} ${round(p.y)}`).join(" ") + (closed ? " Z" : "");
  return (
    <>
      <path d={d} fill="none" stroke="rgb(0, 0, 0)" strokeWidth={5} strokeLinecap="square" />
      <path d={d} fill="none" stroke="rgb(255, 255, 255)" strokeWidth={2} strokeLinecap="square" />
    </>
  );
}

function Handle({ at, index, hot }: { at: Point; index: number; hot: boolean }) {
  const x = round(at.x);
  const y = round(at.y);
  return (
    <g>
      {hot
        ? [
            [-18, 0, -9, 0],
            [9, 0, 18, 0],
            [0, -18, 0, -9],
            [0, 9, 0, 18],
          ].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x + x1} y1={y + y1} x2={x + x2} y2={y + y2} stroke="rgb(255, 255, 255)" strokeWidth={2} />
          ))
        : null}
      <circle data-corner={index} cx={x} cy={y} r={8} fill="none" stroke="rgb(255, 255, 255)" strokeWidth={2} />
      <circle cx={x} cy={y} r={1.5} fill="rgb(0, 0, 0)" />
    </g>
  );
}

export function ChartOverlay(_props: { rect: OverlayRect }) {
  const overlay = api.develop.useDevelopOverlay();
  const state = calibration()((s) => s);
  const drag = React.useRef<Drag | null>(null);
  const [dragged, setDragged] = React.useState<Quad | null>(null);
  const [hot, setHot] = React.useState<readonly boolean[]>([false, false, false, false]);
  const { rect, toScreen, toImage } = overlay;

  // The box on screen: the saved one through the view's mapping, or the view
  // 10 px in; in source UV for the measurement.
  const viewBox = React.useMemo((): Quad | null => {
    if (!rect) return null;
    const [a, b, c, d] = defaultBox(rect.w, rect.h).map((p) => ({ x: rect.x + p.x, y: rect.y + p.y }));
    return [a, b, c, d];
  }, [rect]);
  const savedBox = React.useMemo((): Quad | null => {
    if (!state.box || !toScreen) return null;
    const [a, b, c, d] = state.box.map((p) => toScreen(p.x, p.y));
    return [a, b, c, d];
  }, [state.box, toScreen]);
  const box = dragged ?? savedBox ?? viewBox;

  const toUv = React.useCallback(
    (q: Quad): Quad | null => {
      if (!toImage) return null;
      const [a, b, c, d] = q.map((p) => toImage(p.x, p.y));
      return [a, b, c, d];
    },
    [toImage],
  );

  React.useEffect(() => {
    const uv = box && (state.box ?? toUv(box));
    setLayout(rect && toScreen && uv ? { rect, toScreen, box: uv } : null);
  }, [box, rect, toScreen, toUv, state.box]);
  React.useEffect(() => () => setLayout(null), []);

  if (!box || !toImage) return null;
  const chart = chartAt(state.chart);
  const h = boxHomographies(box);
  const outlines = h ? patchOutlines(chart, h.forward, state.safety) : [];
  const deltas = state.accuracy?.deltas;
  const axis = (from: Point, to: Point) => (h ? [applyHomography(from, h.forward), applyHomography(to, h.forward)] : []);
  const at = (e: React.PointerEvent<Element>): Point => api.develop.framePoint(e.currentTarget, e.clientX, e.clientY);

  return (
    <div
      data-chart-surface=""
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "auto",
        touchAction: "none",
        cursor: hot.some(Boolean) || dragged ? "none" : api.cursors.resolve("default"),
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const p = at(e);
        const active = nearCorners(box, p);
        if (!active.some(Boolean)) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        drag.current = { pointerId: e.pointerId, from: p, start: box, active };
        setDragged(box);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d && d.pointerId === e.pointerId) {
          setDragged(moved(d, at(e)));
          return;
        }
        const near = nearCorners(box, at(e));
        if (near.some((v, k) => v !== hot[k])) setHot(near);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId) return;
        drag.current = null;
        const uv = toUv(moved(d, at(e)));
        setDragged(null);
        if (uv) setBox(uv);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragged(null);
      }}
      onDoubleClick={() => {
        drag.current = null;
        setDragged(null);
        setBox(null);
      }}
    >
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
        <Stroked points={axis({ x: 0.5, y: 1 }, { x: 0.5, y: 0 })} />
        <Stroked points={axis({ x: 0, y: 0.5 }, { x: 1, y: 0.5 })} />
        {outlines.map((o, k) => {
          const [c0, c1, c2, c3] = o.corners;
          const dE = deltas?.[k] ?? 0;
          return (
            <g key={k} data-patch={k}>
              <Stroked points={[c0, c1, c2, c3]} closed />
              {dE > DELTA_E_ONE_CROSS ? <Stroked points={[c0, c2]} /> : null}
              {dE > DELTA_E_TWO_CROSSES ? <Stroked points={[c1, c3]} /> : null}
              <circle cx={round(o.centre.x)} cy={round(o.centre.y)} r={round(o.dotRadius)} fill={css(chart.values[k].lab)} />
            </g>
          );
        })}
        {box.map((p, k) => (
          <Handle key={k} at={p} index={k} hot={hot[k] || (dragged !== null && drag.current?.active[k] === true)} />
        ))}
      </svg>
    </div>
  );
}
