// 초등 연습문제 그림 굽기 — node elemitems/figs.mjs [out/figs.json] [out/svgs.json]
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = path.join(here, "out", "_figs.cjs");
await build({ entryPoints: [path.join(here, "figs-entry.jsx")], bundle: true, platform: "node", format: "cjs", jsx: "automatic", outfile: tmp, logLevel: "warning" });
const a = process.argv[2] || path.join(here, "out", "figs.json"), b = process.argv[3] || path.join(here, "out", "svgs.json");
execFileSync("node", [tmp, a, b], { stdio: "inherit" });
