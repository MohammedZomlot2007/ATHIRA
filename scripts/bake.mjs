// Optional offline render for devices using software WebGL. Run from the
// repository root with Playwright, Chromium and Sharp installed locally.
import { createServer } from "vite";
import { chromium } from "playwright";
import sharp from "sharp";
import { existsSync } from "node:fs";
const width = 480,
  height = 320,
  columns = 8,
  rows = 10;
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
            `<link rel="icon" href="data:,"><body style="margin:0;width:100vw;height:100vh"><div id="app" style="height:100%"></div><script type="module" src="/renderer.jsx"></script></body>`,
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
    import {Canvas} from '@react-three/fiber';import {Bottle} from '/src/Scene.tsx';import {stageFov as fov} from '/src/flight.ts';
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
    viewport: { width, height },
    hasTouch: true,
  });
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 260));
  });
  await p.goto(server.resolvedUrls.local[0] + "capture.html");
  await p.waitForFunction(() => !!window.draw, null, { timeout: 45000 });

  const render = async (t) =>
    Buffer.from(await p.evaluate((n) => window.draw(n * 7), t), "base64");
  if (process.env.PROOF) {
    const proof = [
      0, 0.133, 0.178, 0.292, 0.381, 0.467, 0.535, 0.57, 0.666, 0.7, 0.759,
      0.81, 0.862, 0.945, 1,
    ];
    const tiles = [];
    for (const [i, t] of proof.entries())
      tiles.push({
        input: await render(t),
        left: (i % 3) * width,
        top: Math.floor(i / 3) * height,
      });
    await sharp({
      create: {
        width: 3 * width,
        height: 5 * height,
        channels: 4,
        background: "#30221b",
      },
    })
      .composite(tiles)
      .webp({ quality: 93 })
      .toFile("../proof.webp");
  } else {
    for (let sheet = 0; sheet < 3; sheet++) {
      const tiles = [];
      for (let i = 0; i < columns * rows; i++) {
        const n = i + 80 * sheet,
          input = await render(n / 239);
        if (i % 16 === 0) console.log(n, input.length);
        tiles.push({
          input,
          left: (i % columns) * width,
          top: Math.floor(i / columns) * height,
        });
      }
      await sharp({
        create: {
          width: width * columns,
          height: height * rows,
          channels: 4,
          background: "#0000",
        },
      })
        .composite(tiles)
        .webp({ quality: 85, alphaQuality: 93, effort: 4 })
        .toFile("public/flight" + (sheet || "") + ".webp");
    }
    await p.setViewportSize({ width: 1800, height: 1200 });
    await p.waitForTimeout(550);
    for (const [i, t] of [0, 0.759, 0.81, 0.862].entries()) {
      const picture = await render(t);
      await sharp(picture)
        .extract({ left: 450, top: 150, width: 900, height: 900 })
        .webp({ quality: 95 })
        .toFile(
          "public/" + (i === 0 ? "bottle" : "detail" + (i - 1)) + ".webp",
        );
    }
  }
  console.log("PASS");
} finally {
  await browser.close();
  await server.close();
}
