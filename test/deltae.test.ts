// CIEDE2000 and the accuracy readout against darktable's `_delta_E_2000` and
// `_update_delta_E_label` (through chart_ref.c).

import { describe, expect, it } from "vitest";
import { accuracySummary, deltaE2000 } from "../src/deltae";
import { vectors } from "./support/chart-vectors";

describe("deltaE2000, against _delta_E_2000", () => {
  it("agrees on every case, to the last bit", () => {
    expect(vectors.deltaE.length).toBeGreaterThan(600);
    const wrong = vectors.deltaE.filter((c) => deltaE2000(c.ref, c.test) !== c.de);
    expect(wrong.map((c) => ({ ref: c.ref, test: c.test, want: c.de, got: deltaE2000(c.ref, c.test) }))).toEqual([]);
  });

  it("is zero for a colour against itself, neutral or not", () => {
    expect(deltaE2000([50, 0, 0], [50, 0, 0])).toBe(0);
    expect(deltaE2000([0, 0, 0], [0, 0, 0])).toBe(0);
    expect(deltaE2000([61.35, 34.81, 18.38], [61.35, 34.81, 18.38])).toBe(0);
  });

  it("stays finite for perfectly neutral pairs (the C_avg guard)", () => {
    const d = deltaE2000([50, 0, 0], [60, 0, 0]);
    expect(Number.isFinite(d)).toBe(true);
    expect(d).toBeGreaterThan(0);
  });

  it("gives Sharma, Wu and Dalal's published value where both hues are positive", () => {
    // Test data pair 13 of their 2005 paper: 1.0000.
    expect(deltaE2000([50, 2.5, 0], [50, 3.1736, 0.5854])).toBeCloseTo(1, 3);
  });

  it("keeps upstream's `2 pi - h` for a negative hue, which the published pair 1 shows", () => {
    // The paper has 2.0425 here. Upstream turns a negative hue into 2 pi - h
    // rather than 2 pi + h, so it answers 1.6838, and this port answers the same.
    expect(deltaE2000([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(1.6838, 3);
  });
});

describe("accuracySummary, against _update_delta_E_label", () => {
  vectors.summary.forEach((c, n) => {
    it(`case ${n}: ${c.rating}`, () => {
      expect(accuracySummary(c.deltas)).toEqual({ avg: c.avg, max: c.max, worst: c.worst, rating: c.rating });
    });
  });

  it("puts each threshold on the kinder side: at most 1.2, 2.3, 3.4", () => {
    const rating = (x: number) => accuracySummary([x]).rating;
    expect(rating(Math.fround(1.2))).toBe("very good");
    expect(rating(Math.fround(2.3))).toBe("good");
    expect(rating(Math.fround(3.4))).toBe("passable");
    expect(rating(Math.fround(3.5))).toBe("bad");
  });

  it("reports the first patch as worst when every difference is zero", () => {
    expect(accuracySummary([0, 0, 0])).toEqual({ avg: 0, max: 0, worst: 0, rating: "very good" });
  });
});
