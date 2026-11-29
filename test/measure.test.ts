// Patch extraction and the overlay geometry against darktable's
// `_extract_patches` and expose code (through chart_ref.c), on a chart
// rendered through a known homography.

import { describe, expect, it } from "vitest";
import { CHARTS } from "../src/charts";
import { accuracySummary } from "../src/deltae";
import { applyHomography } from "../src/homography";
import { boxHomographies, defaultBox, extractPatches, IDEAL_BOX, patchOutlines } from "../src/measure";
import { chartFrame, pt, quad, vectors } from "./support/chart-vectors";

describe("extractPatches, against _extract_patches", () => {
  vectors.measure.forEach((c, n) => {
    const label = `case ${n}: chart ${c.chart}, safety ${c.safety}, box ${c.box.map((p) => p.join(",")).join(" ")}`;

    if (!c.ok) {
      it(`${label}: refuses a degenerate box`, () => {
        const maps = boxHomographies(quad(c.box));
        expect(maps).toBeNull();
        const frame = { data: new Float32Array(240 * 160 * 4), width: 240, height: 160 };
        expect(extractPatches(frame, quad(c.box), CHARTS[c.chart], c.safety)).toBeNull();
      });
      return;
    }

    it(`${label}: means, counts, XYZ, Lab and ΔE agree bit for bit`, () => {
      const maps = boxHomographies(quad(c.box));
      expect(maps).not.toBeNull();
      expect(Array.from(maps!.forward)).toEqual(c.h);
      expect(Array.from(maps!.inverse)).toEqual(c.inv);

      const frame = chartFrame(c, (p) => applyHomography(p, maps!.inverse));
      const got = extractPatches(frame, quad(c.box), CHARTS[c.chart], c.safety)!;
      const want = c.patches!;
      expect(got).toHaveLength(want.length);
      got.forEach((m, k) => {
        expect(m.count, `patch ${k} count`).toBe(want[k].count);
        expect(Array.from(m.rgb), `patch ${k} rgb`).toEqual(want[k].rgb);
        expect(Array.from(m.xyz), `patch ${k} xyz`).toEqual(want[k].xyz);
        expect(Array.from(m.lab), `patch ${k} lab`).toEqual(want[k].lab);
        expect(m.deltaE, `patch ${k} deltaE`).toBe(want[k].de);
      });
      expect(accuracySummary(got.map((m) => m.deltaE))).toEqual(c.summary);
    });

    it(`${label}: outlines, centres and dot radii agree`, () => {
      const maps = boxHomographies(quad(c.box))!;
      const got = patchOutlines(CHARTS[c.chart], maps.forward, c.safety);
      const want = c.outlines!;
      expect(got).toHaveLength(want.length);
      got.forEach((o, k) => {
        expect(o.corners.map((p) => [p.x, p.y])).toEqual(want[k].corners);
        expect([o.centre.x, o.centre.y]).toEqual(want[k].centre);
        expect(o.dotRadius).toBe(want[k].dot);
      });
    });
  });

  it("measures real colours: a rendered chart reads back its own patches", () => {
    const c = vectors.measure[1];
    const maps = boxHomographies(quad(c.box))!;
    const frame = chartFrame(c, (p) => applyHomography(p, maps.inverse));
    const got = extractPatches(frame, quad(c.box), CHARTS[c.chart], c.safety)!;
    got.forEach((m, k) => {
      // patch k was painted ((k*53 + channel*97) % 251 + 2) / 256, plus noise under 1/256
      for (let ch = 0; ch < 3; ch++) {
        const painted = ((k * 53 + ch * 97) % 251 + 2) / 256;
        expect(Math.abs(m.rgb[ch] - painted)).toBeLessThan(1 / 256);
      }
    });
  });

  it("leaves a patch outside the frame at zero, with its ΔE against black", () => {
    const c = vectors.measure[10];
    const frame = { data: new Float32Array(c.width * c.height * 4), width: c.width, height: c.height };
    const got = extractPatches(frame, quad(c.box), CHARTS[c.chart], c.safety)!;
    const empty = got.find((m) => m.count === 0)!;
    expect(empty).toBeDefined();
    expect(Array.from(empty.rgb)).toEqual([0, 0, 0]);
    expect(Array.from(empty.lab)).toEqual([0, 0, 0]);
  });
});

describe("defaultBox", () => {
  it("is the view minus 10 px a side, top left first, clockwise", () => {
    const [tl, tr, br, bl] = defaultBox(640, 480);
    expect(tl).toEqual({ x: 10, y: 10 });
    expect(tr).toEqual({ x: 630, y: 10 });
    expect(br).toEqual({ x: 630, y: 470 });
    expect(bl).toEqual({ x: 10, y: 470 });
  });

  it("is a box the chart can be solved from", () => {
    expect(boxHomographies(defaultBox(640, 480))).not.toBeNull();
    expect(IDEAL_BOX.map((p) => [p.x, p.y])).toEqual([[0, 0], [1, 0], [1, 1], [0, 1]]);
    expect(pt([1, 2])).toEqual({ x: 1, y: 2 });
  });
});
