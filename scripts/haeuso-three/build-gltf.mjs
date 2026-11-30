// 스며듦 — three.js r149(UMD · public/haeuso/three.min.js)에 맞는 glTF 로더 묶음을 만든다.
//   r148부터 examples/js(전역용)가 없어져, examples/jsm 의 로더를 전역 THREE 를 쓰는 IIFE 한 장으로 묶는다.
//   준비:  mkdir /tmp/three149 && cd /tmp/three149 && npm pack three@0.149.0 && tar xzf three-0.149.0.tgz
//   실행:  node scripts/haeuso-three/build-gltf.mjs /tmp/three149/package
//   결과:  public/haeuso/three-gltf.min.js — THREE.GLTFLoader · THREE.SkeletonUtils · THREE.MeshoptDecoder (window.SM_GLTF 로도)
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const PKG = path.resolve(process.argv[2] || "/tmp/three149/package");
const ver = JSON.parse(fs.readFileSync(path.join(PKG, "package.json"), "utf8")).version;
if (!/^0\.149\./.test(ver)) { console.error(`three ${ver} — r149 가 아니다(게임의 three.min.js 와 맞춰야 한다)`); process.exit(1); }

const entry = `
import { GLTFLoader } from ${JSON.stringify(path.join(PKG, "examples/jsm/loaders/GLTFLoader.js"))};
import * as SkeletonUtils from ${JSON.stringify(path.join(PKG, "examples/jsm/utils/SkeletonUtils.js"))};
import { MeshoptDecoder } from ${JSON.stringify(path.join(PKG, "examples/jsm/libs/meshopt_decoder.module.js"))};
const out = { GLTFLoader, SkeletonUtils, MeshoptDecoder, three: ${JSON.stringify(ver)} };
window.SM_GLTF = out;
try { window.THREE.GLTFLoader = GLTFLoader; window.THREE.SkeletonUtils = SkeletonUtils; window.THREE.MeshoptDecoder = MeshoptDecoder; } catch (e) {}
`;
const globalThree = {
  name: "global-three",
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: "three", namespace: "global-three" }));
    b.onLoad({ filter: /.*/, namespace: "global-three" }, () => ({ contents: "module.exports = window.THREE;", loader: "js" }));
  },
};
const outfile = path.join(ROOT, "public/haeuso/three-gltf.min.js");
await esbuild.build({
  stdin: { contents: entry, resolveDir: ROOT, loader: "js" },
  bundle: true, format: "iife", minify: true, target: "es2019", legalComments: "none", plugins: [globalThree], outfile,
  banner: { js: `/* three.js r149 GLTFLoader + SkeletonUtils + MeshoptDecoder — MIT © three.js authors · meshoptimizer © Arseny Kapoulkine. 전역 THREE(three.min.js) 뒤에 읽는다. scripts/haeuso-three/build-gltf.mjs 로 만든다 */` },
});
console.log(`${path.relative(ROOT, outfile)} — ${(fs.statSync(outfile).size / 1024).toFixed(1)} KB (three ${ver})`);
