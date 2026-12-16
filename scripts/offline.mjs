import fs from "node:fs";
import path from "node:path";
import { build } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const result = await build({
  root,
  configFile: false,
  base: "./",
  logLevel: "error",
  build: {
    write: false,
    assetsInlineLimit: 10000000,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const css = result.output.find((x) => x.fileName.endsWith(".css")).source,
  js = result.output.find((x) => x.type === "chunk" && x.isEntry).code;
const notes = fs
  .readdirSync("public/licenses")
  .map((f) => fs.readFileSync(path.join("public/licenses", f), "utf8"));
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#080603"><title>ATHIRA V2 · أثيرة</title><link rel="icon" href="data:image/svg+xml;base64,' +
  fs.readFileSync("public/mark.svg", "base64") +
  '"><style>' +
  css +
  '</style></head><body><div id="root"></div><script type="application/json" id="notices">' +
  JSON.stringify(notes).replaceAll("<", "\\u003c") +
  '</script><script type="module">' +
  js.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
fs.writeFileSync(process.argv[2] || "ATHIRA-V2.html", html);
console.log(
  "Offline file",
  Math.round(html.length / 1024),
  "KiB",
  result.output.map((x) => x.fileName),
);
