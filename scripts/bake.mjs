// Optional offline render for devices using software WebGL. Run from the
// repository root with Playwright, Chromium and Sharp installed locally.
import { createServer } from "vite";
import { chromium } from "playwright";
import sharp from "sharp";
import { existsSync } from "node:fs";
const size = 272,
  columns = 13,
  count = columns * columns;
const server = await createServer({
  server: { host: "127.0.0.1", port: 5498 },
  logLevel: "error",
  plugins: [
    {
      name: "bake-flight",
      configureServer(server) {
        server.middlewares.use("/capture.html", (_, res) => {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(
            `<body style="margin:0;width:272px;height:272px"><div id="app" style="height:100%"></div><script type="module" src="/renderer.jsx"></script></body>`,
          );
        });
      },
      resolveId(id) {
        if (id === "/renderer.jsx")
          return process.cwd().replaceAll("\\\\", "/") + "/renderer.jsx";
      },
      load(id) {
        if (id.endsWith("/renderer.jsx"))
          return `
    import React from 'react';import {createRoot} from 'react-dom/client';
    import {Canvas} from '@react-three/fiber';import {Bottle} from '/src/Scene.tsx';import {fov} from '/src/flight.ts';
    import '@fontsource/inter/latin-400.css';import '@fontsource/cormorant-garamond/latin-400.css';import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
    const head={view:0,position:0,moving:false};
    const tick=()=>new Promise(r=>requestAnimationFrame(r));
    function ready(){
      window.draw=async p=>{
        head.position=head.view=p;head.invalidate();await tick();await tick();
        return document.querySelector("canvas").toDataURL("image/png").split(",")[1];
      }
    }
    Promise.all([document.fonts.load('100px "Cormorant Garamond"'),document.fonts.load('40px Inter'),document.fonts.load('124px "IBM Plex Sans Arabic"','أثيرة')]).then(()=>{
    createRoot(document.getElementById('app')).render(<Canvas camera={{fov}} frameloop="demand" dpr={1} gl={{preserveDrawingBuffer:true,alpha:true}}><Bottle playhead={head} paused={true} angle={-.235} zoom={1} burst={0} ready={ready}/></Canvas>)})
  `;
      },
    },
  ],
});
await server.listen();
const executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch({
  executablePath:
    executablePath && existsSync(executablePath) ? executablePath : undefined,
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-gpu-watchdog",
  ],
});
try {
  const p = await browser.newPage({
    viewport: { width: size, height: size },
    hasTouch: true,
  });
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 260));
  });
  await p.goto(server.resolvedUrls.local[0] + "capture.html");
  await p.waitForFunction(() => !!window.draw, null, { timeout: 45000 });
  const tiles = [];
  for (let i = 0; i < count; i++) {
    const input = Buffer.from(
      await p.evaluate((n) => window.draw(n / 24), i),
      "base64",
    );
    if (i % 12 === 0) console.log(i, input.length);
    tiles.push({
      input,
      left: (i % columns) * size,
      top: Math.floor(i / columns) * size,
    });
  }
  const img = sharp({
    create: {
      width: size * columns,
      height: size * columns,
      channels: 4,
      background: "#0000",
    },
  }).composite(tiles);
  await img
    .webp({ quality: 82, alphaQuality: 88, effort: 4 })
    .toFile("public/flight.webp");
  console.log("PASS");
} finally {
  await browser.close();
  await server.close();
}
