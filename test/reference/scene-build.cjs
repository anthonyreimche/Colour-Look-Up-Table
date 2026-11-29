// Regenerates scene-vectors.json from scene_ref.c (libre-dt-lab's
// colorchecker code) with gcc. The committed JSON is what the tests read, so
// a machine without a compiler still runs the suite; run this after touching
// the C.
"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const dir = __dirname;
const build = path.join(dir, ".build");
fs.mkdirSync(build, { recursive: true });
const exe = path.join(build, process.platform === "win32" ? "scene_ref.exe" : "scene_ref");

// -ffp-contract=off: no fused multiply-adds, so every float operation rounds
// as the C reads, and the TypeScript model can match it bit for bit.
const cc = spawnSync("gcc", ["-O2", "-std=c11", "-ffp-contract=off", path.join(dir, "scene_ref.c"), "-o", exe, "-lm"], { stdio: "inherit" });
if (cc.error || cc.status !== 0) {
  console.error("gcc is required to regenerate scene-vectors.json (the committed file still serves the tests)");
  process.exit(2);
}

const run = spawnSync(exe, [], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
if (run.status !== 0) {
  console.error(run.stderr);
  process.exit(run.status ?? 1);
}
JSON.parse(run.stdout);
fs.writeFileSync(path.join(dir, "scene-vectors.json"), run.stdout);
console.log(`wrote ${path.join(dir, "scene-vectors.json")} (${run.stdout.length} bytes)`);
