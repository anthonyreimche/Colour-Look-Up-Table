// Colour Look Up Table in the interface's language (Safelight 3.2.11, #326).
// Its text is keyed by the English: the panel reads it through api.i18n, and
// what it registers (the panel's title) Safelight translates under the same
// key. Every locale file translates every key the extension shows. Undo's step
// names and their details stay English, because they are saved with the edit.

import * as React from "react";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { DEFAULT_PARAMS, linearSrgbFromLab, type Params } from "../src/model";
import { ColourLutPanel, RATING_LABEL } from "../src/Panel";
import { sceneBagPatch } from "../src/scene-params";
import manifest from "../safelight.json";
import { VIEW_H, VIEW_W, fakeApi, type Rig } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => {
  cleanup();
  deactivate();
});

function open(params: Params, options?: Parameters<typeof fakeApi>[1]): Rig {
  const rig = fakeApi(sceneBagPatch(params), options);
  activate(rig.api);
  render(<ColourLutPanel />);
  return rig;
}

/** Calibration on, the chart overlay drawn and a grey view measured, so the
 *  accuracy readout shows. `messages` names the switch and the button. */
async function measureGrey(rig: Rig, messages: Record<string, string> = {}) {
  const shown = (key: string) => messages[key] ?? key;
  fireEvent.click(screen.getByRole("switch", { name: shown("Calibrate with a colour chart") }));
  const Overlay = rig.canvasTool()!.overlay;
  render(<Overlay rect={{ x: 0, y: 0, w: VIEW_W, h: VIEW_H }} />);
  const rgb = linearSrgbFromLab([50, 0, 0]);
  const data = new Float32Array(VIEW_W * VIEW_H * 4);
  for (let i = 0; i < VIEW_W * VIEW_H; i++) data.set([rgb[0], rgb[1], rgb[2], 1], 4 * i);
  rig.setFrame({ data, width: VIEW_W, height: VIEW_H });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: shown("Measure") })));
}

/** Every key the extension shows: what it registers, and what its panel asks
 *  for in every state it has (CIE XYZ with a full chart; CIE Lab with an empty
 *  cell; calibrating, with a measurement). Only the measured rating shows, so
 *  the others are added from the panel's own list. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name, ...Object.values(RATING_LABEL)]);
  const full = open(DEFAULT_PARAMS);
  for (const p of full.panels) keys.add(p.title);
  for (const k of full.asked) keys.add(k);
  cleanup();
  deactivate();
  const sparse = open({ ...DEFAULT_PARAMS, colourSpace: "lab", patches: DEFAULT_PARAMS.patches.slice(0, 23) });
  for (const k of sparse.asked) keys.add(k);
  cleanup();
  deactivate();
  const calibrating = open(DEFAULT_PARAMS);
  await measureGrey(calibrating);
  expect(screen.getByText(/^Input ΔE: /)).toBeTruthy();
  for (const k of calibrating.asked) keys.add(k);
  return keys;
}

describe("Colour Look Up Table in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    expect(keys).toContain("Empty cell");
    expect(keys).toContain("Exposure reference");
    expect(keys).toContain("Source accuracy");
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the panel in the language in use, and keeps Undo's step names in English", () => {
    const de = locale("de");
    const rig = open(DEFAULT_PARAMS, { language: "de", messages: de });
    const labels = rig.sliders(document.body).map((s) => s.label);
    expect(labels).toEqual([de.Lightness, de.Tint, de["Blue-yellow"], de.Saturation, de.Smoothness]);
    expect(screen.getByRole("combobox", { name: de["Colour space"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Feld 1" })).toBeTruthy();
    expect(screen.getByRole("option", { name: de["Fuji Velvia emulation"] })).toBeTruthy();
    rig.sliders(document.body)[0].onCommit?.();
    expect(rig.commits).toEqual(["Colour Look Up Table lightness"]);
    expect(rig.details).toEqual(["Patch 1"]);
  });

  it("reads out a measurement in the language in use", async () => {
    const fr = locale("fr");
    await measureGrey(open(DEFAULT_PARAMS, { language: "fr", messages: fr }), fr);
    expect(screen.getByText(/^ΔE d'entrée : moy\. \d+\.\d\d ; max\. \d+\.\d\d \(pastille \d+\)$/)).toBeTruthy();
    expect(screen.getByText(fr["Source accuracy"])).toBeTruthy();
  });
});
