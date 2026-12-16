// Optional offline render for devices using software WebGL. Run from the
// repository root with Playwright, Chromium and Sharp installed locally.
import { createServer } from "vite";
import { chromium } from "playwright";
import sharp from "sharp";
import { stops } from "../src/flight.ts";
import { existsSync } from "node:fs";
const width = 480,
  height = 320,
  columns = 4,
  rows = 4;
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
    import {Canvas} from '@react-three/fiber';import {Bottle} from '/src/Scene.tsx';import {fov} from '/src/flight.ts';
    import '@fontsource/inter/latin-400.css';import '@fontsource/cormorant-garamond/latin-400.css';import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
    const head={baking:true,view:0,position:0,moving:false};
    const tick=()=>new Promise(r=>requestAnimationFrame(r));
    function ready(){
      window.draw=async (p,index)=>{head.edition=index;head.clean=index!==undefined;
        head.position=head.view=p;head.invalidate();await tick();await tick();
        return document.querySelector("canvas").toDataURL("image/png").split(",")[1];
      }
    }
    Promise.all([document.fonts.load('100px "Cormorant Garamond"'),document.fonts.load('40px Inter'),document.fonts.load('124px "IBM Plex Sans Arabic"','أثيرة')]).then(()=>{
    createRoot(document.getElementById('app')).render(<Canvas camera={{fov}} frameloop="demand" dpr={1} gl={{preserveDrawingBuffer:true,alpha:true}}><Bottle playhead={head} paused={true}  ready={ready}/></Canvas>)})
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
    "--disable-gpu-shader-disk-cache",
    "--disable-background-networking",
    "--disk-cache-size=1048576",
  ],
});
try {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
  });
  p.on("pageerror", (e) => {
    throw Error(e.message.slice(0, 400));
  });
  p.on("console", (e) => {
    if (e.type() === "error" || e.type() === "warning")
      console.log(e.text().slice(0, 900));
  });
  await p.goto(server.resolvedUrls.local[0] + "capture.html");
  await p.waitForFunction(() => !!window.draw, null, { timeout: 45000 });

  const render = async (t) =>
    Buffer.from(await p.evaluate((n) => window.draw(n), t), "base64");
  if (process.env.PROOF) {
    const proof = process.env.SHORT
      ? [0, 0.265, 0.495, 0.67, 0.825, 0.042]
      : [
          0, 0.09, 0.128, 0.174, 0.214, 0.265, 0.32, 0.35, 0.422, 0.495, 0.585,
          0.67, 0.75, 0.825, 1, 0.833, 1,
        ];
    const tiles = [];
    for (const [i, t] of proof.entries())
      tiles.push({
        input: process.env.CLEAN
          ? Buffer.from(
              await p.evaluate((i) => window.draw(0, i % 5), i),
              "base64",
            )
          : await render(t),
        left: (i % 3) * width,
        top: Math.floor(i / 3) * height,
      });
    await sharp({
      create: {
        width: 3 * width,
        height: Math.ceil(proof.length / 3) * height,
        channels: 4,
        background: "#30221b",
      },
    })
      .composite(tiles)
      .webp({ quality: 93 })
      .toFile("../v2-proof.webp");
  } else {
    // Re-render just the opening and cap detail after a foil adjustment.
    const introOnly = process.env.INTRO_ONLY === "1";
    for (let sheet = 0; sheet < (introOnly ? 3 : 20); sheet++) {
      const tiles = [];
      for (let i = 0; i < columns * rows; i++) {
        const n = i + columns * rows * sheet,
          input = await render(n / 319);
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
        .toFile("art/flight" + sheet + ".webp");
    }
    if (!introOnly) {
      await p.setViewportSize({ width: 1800, height: 1200 });
      await p.waitForTimeout(550);
      // Isolated front views share optics and foil with the interactive models.
      for (let i = 0; i < 5; i++) {
        const input = Buffer.from(
          await p.evaluate((i) => window.draw(1, i), i),
          "base64",
        );
        await sharp(input)
          .extract({ left: 592, top: 166, width: 616, height: 899 })
          .resize(416)
          .webp({ quality: 95, alphaQuality: 96 })
          .toFile("art/edition" + i + ".webp");
      }
      for (const [i, t] of stops.entries()) {
        const picture = await render(t);
        await sharp(picture)
          .resize(1440)
          .webp({ quality: 95 })
          .toFile("art/still" + i + ".webp");
      }
    }
  }
  console.log("PASS");
} finally {
  await browser.close();
  await server.close();
}
