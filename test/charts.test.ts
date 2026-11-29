// The seven charts against darktable's own table (colorchecker.h through
// chart_ref.c): every name, shape, reference colour and patch position.

import { describe, expect, it } from "vitest";
import { CHARTS, chartAt } from "../src/charts";
import { vectors } from "./support/chart-vectors";

describe("charts, against colorchecker.h", () => {
  it("lists the seven upstream charts in upstream's order", () => {
    expect(CHARTS).toHaveLength(7);
    expect(vectors.charts.slice(0, 7).map((c) => c.name)).toEqual(CHARTS.map((c) => c.name));
  });

  for (let i = 0; i < 7; i++) {
    const c = vectors.charts[i];
    it(c.name, () => {
      const t = CHARTS[i];
      expect(t.ratio).toBe(c.ratio);
      expect(t.radius).toBe(c.radius);
      expect(t.patches).toBe(c.patches);
      expect(t.size).toEqual(c.size);
      expect([t.middleGrey, t.white, t.black]).toEqual([c.middle_grey, c.white, c.black]);
      expect(t.values).toHaveLength(c.patches);
      t.values.forEach((p, k) => {
        expect(p.name).toBe(c.values[k].name);
        expect(Array.from(p.lab)).toEqual(c.values[k].Lab);
        expect(p.x).toBe(c.values[k].x);
        expect(p.y).toBe(c.values[k].y);
      });
    });
  }

  it("falls back to the post-2014 X-Rite chart, as dt_get_color_checker does", () => {
    const fallback = vectors.charts[7];
    expect(fallback.name).toBe(vectors.charts[1].name);
    expect(chartAt(7)).toBe(CHARTS[1]);
    expect(chartAt(-1)).toBe(CHARTS[1]);
    expect(chartAt(99)).toBe(CHARTS[1]);
    expect(chartAt(Number.NaN)).toBe(CHARTS[1]);
    expect(chartAt(4)).toBe(CHARTS[4]);
  });

  it("is frozen, so no caller can edit the reference colours", () => {
    expect(Object.isFrozen(CHARTS)).toBe(true);
    expect(Object.isFrozen(CHARTS[0])).toBe(true);
    expect(Object.isFrozen(CHARTS[0].values[0])).toBe(true);
    expect(Object.isFrozen(CHARTS[0].values[0].lab)).toBe(true);
  });

  it("names no software program", () => {
    for (const c of CHARTS) expect(c.name).not.toMatch(/darktable|ansel/i);
  });
});
