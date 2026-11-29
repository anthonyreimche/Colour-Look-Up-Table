// The model's groundwork, beside its checks against upstream
// (scene-model.test.ts): the fast logarithm, the defaults, and the Lab
// conversion the tests and the patch chart draw with, which undoes the one
// the stage reads with.

import { describe, expect, it } from "vitest";
import { COLORCHECKER_LAB, DEFAULT_PARAMS, fastlog2, isIdle, linearSrgbFromLab, type PatchSet, type Vec3 } from "../src/model";
import { labFromLinear } from "../src/sample";
import { sceneCases, sceneParamsOf } from "./support/scene-vectors";

describe("fastlog2", () => {
  it("approximates log2 to about 1e-4", () => {
    for (const x of [1e-8, 0.01, 0.5, 1, 2, 3, 10, 1234.5, 1e5]) expect(Math.abs(fastlog2(x) - Math.log2(x))).toBeLessThan(2e-4);
  });
});

describe("defaults", () => {
  it("are upstream's: the 24 ColorChecker patches, each its own target, in XYZ against the white patch", () => {
    const c = sceneCases.find((k) => k.name === "defaults");
    if (!c) throw new Error("missing case");
    const want = sceneParamsOf(c);
    expect(DEFAULT_PARAMS.patches.map((p) => p.source.map(Math.fround))).toEqual(want.patches.map((p) => p.source));
    expect(DEFAULT_PARAMS.patches.map((p) => p.target.map(Math.fround))).toEqual(want.patches.map((p) => p.target));
    expect([DEFAULT_PARAMS.colourSpace, DEFAULT_PARAMS.anchor, DEFAULT_PARAMS.smoothness]).toEqual([want.colourSpace, want.anchor, want.smoothness]);
    expect(COLORCHECKER_LAB).toHaveLength(24);
  });

  it("are idle, and moving one target makes them active", () => {
    expect(isIdle(DEFAULT_PARAMS)).toBe(true);
    const moved: PatchSet = {
      patches: DEFAULT_PARAMS.patches.map((p, k) => (k === 3 ? { ...p, target: [p.target[0] + 1, p.target[1], p.target[2]] as Vec3 } : p)),
    };
    expect(isIdle(moved)).toBe(false);
    expect(isIdle({ patches: [] })).toBe(true);
  });
});

describe("Lab plumbing", () => {
  it("takes the stage's Lab back to the linear Rec.709 it came from", () => {
    for (const rgb of [
      [0.2, 0.4, 0.6],
      [1, 1, 1],
      [0.001, 0.5, 0.02],
      [1.4, -0.05, 0.3],
    ] as Vec3[]) {
      const back = linearSrgbFromLab(labFromLinear(rgb));
      for (let k = 0; k < 3; k++) expect(back[k]).toBeCloseTo(rgb[k], 5);
    }
  });

  // darktable's matrix rows sum to 0.96422 and 0.82521 against its D50 white
  // of 0.9642 and 0.8249, so white lands a few hundredths off neutral.
  it("puts white at L 100, within a few hundredths of neutral", () => {
    const [L, a, b] = labFromLinear([1, 1, 1]);
    expect(L).toBeCloseTo(100, 4);
    expect(Math.abs(a)).toBeLessThan(0.05);
    expect(Math.abs(b)).toBeLessThan(0.05);
  });
});
