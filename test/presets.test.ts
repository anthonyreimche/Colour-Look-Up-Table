// The presets against upstream's: libre-dt-lab's init_presets() run by
// scene_ref.c, in the same order, with the same floats, the same settings
// after legacy_params and the same pixels from the scene-referred stage.

import { describe, expect, it } from "vitest";
import { mapScene, solve, type PatchSet } from "../src/model";
import { PRESETS, decodeParams } from "../src/presets";
import { sceneInputs, sceneOutAt, sceneParamsOf, scenePresets } from "./support/scene-vectors";

const asFloats = (p: PatchSet) => p.patches.map((k) => [...k.source.map(Math.fround), ...k.target.map(Math.fround)]);

describe("presets", () => {
  it("are libre-dt-lab's eight, in its order: two registered as version 4, six as version 2", () => {
    expect(scenePresets.map((p) => p.version)).toEqual([4, 4, 2, 2, 2, 2, 2, 2]);
    expect(PRESETS).toHaveLength(scenePresets.length);
    expect(PRESETS.map((p) => p.params.patches.length)).toEqual(scenePresets.map((d) => d.num_patches));
  });

  PRESETS.forEach((preset, i) => {
    it(`${preset.label}: in Lab against the white patch, unsmoothed, as upstream migrates it, and its pixels`, () => {
      const up = sceneParamsOf(scenePresets[i]);
      expect([preset.params.colourSpace, preset.params.anchor, preset.params.smoothness]).toEqual(["lab", "white", 0]);
      expect([up.colourSpace, up.anchor, up.smoothness]).toEqual(["lab", "white", 0]);
      expect(asFloats(preset.params)).toEqual(asFloats(up));
      const s = solve(preset.params);
      const wrong = sceneInputs.filter((rgb, k) => mapScene(s, rgb).some((v, c) => v !== sceneOutAt(scenePresets[i], k)[c]));
      expect(wrong).toEqual([]);
    });
  });

  it("have unique ids, and labels without another program's name", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    for (const p of PRESETS) expect(p.label).not.toMatch(/darktable/i);
  });

  it("refuses hex of the wrong length", () => {
    expect(() => decodeParams("00")).toThrow(/hex digits/);
  });
});
