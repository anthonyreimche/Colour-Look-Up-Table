// The homography against darktable's own chart/common.c (through chart_ref.c):
// the 9x9 double solve, and the two float applications.

import { describe, expect, it } from "vitest";
import { applyHomography, applyHomographyScaling, getHomography } from "../src/homography";
import { pt, vectors } from "./support/chart-vectors";

describe("getHomography, against chart/common.c", () => {
  vectors.homography.forEach((c, n) => {
    it(`case ${n}: ${c.ok ? "solves" : "reports a singular system"}`, () => {
      const h = getHomography(c.source.map(pt), c.target.map(pt));
      if (!c.ok) {
        expect(h).toBeNull();
        return;
      }
      expect(h).not.toBeNull();
      expect(Array.from(h as Float32Array)).toEqual(c.h);
    });

    if (c.ok) {
      it(`case ${n}: applies and measures scaling bit for bit`, () => {
        const h = getHomography(c.source.map(pt), c.target.map(pt)) as Float32Array;
        expect(c.points.length).toBe(25);
        for (const p of c.points) {
          const q = applyHomography(pt(p.p), h);
          expect([q.x, q.y]).toEqual(p.out);
          expect(applyHomographyScaling(pt(p.p), h)).toBe(p.scaling);
        }
      });
    }
  });

  it("maps the chart square's corners onto the box it was solved for", () => {
    const box = [
      { x: 41.5, y: 22.25 },
      { x: 287.75, y: 61.125 },
      { x: 261.5, y: 198 },
      { x: 19, y: 170.375 },
    ];
    const ideal = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const h = getHomography(ideal, box) as Float32Array;
    ideal.forEach((c, i) => {
      const q = applyHomography(c, h);
      expect(q.x).toBeCloseTo(box[i].x, 3);
      expect(q.y).toBeCloseTo(box[i].y, 3);
    });
  });
});
