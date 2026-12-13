# ATHIRA · أثيرة

[Visit ATHIRA](https://athira-mu.vercel.app/) · [GitHub Pages](https://mohammedzomlot2007.github.io/ATHIRA/) · [Download ZIP](https://github.com/MohammedZomlot2007/ATHIRA/archive/refs/heads/main.zip)

A personal fragrance storefront concept by Mohammed Zomlot. The bergamot, jasmine and amber composition is proposed. The site has no checkout, backend or API keys.

أثيرة تصوّر شخصي لمتجر عطور من تصميم وتطوير محمد زملط. حرّك الزجاجة بالسحب أو مرّر الصفحة لاكتشاف البرغموت والياسمين والعنبر. يمكنك اختيار العربية من أعلى الصفحة.

![ATHIRA in a desktop browser](preview.webp)

## Get the code

Choose **Code → Download ZIP** on [GitHub](https://github.com/MohammedZomlot2007/ATHIRA), extract the archive and open the folder containing package.json. You can also clone the repository.

```sh
git clone https://github.com/MohammedZomlot2007/ATHIRA.git
cd ATHIRA
```

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the URL printed in the terminal. To build and preview the production site locally, run the following commands.

```sh
npm run build
npm run preview
```

## Explore and edit

Scroll through eight views or select a chapter. Drag horizontally, use the toolbar, or focus the bottle and use the left/right arrows, +, −, Home and Space. Choose Explore the bottle to see the cap lift. The last chapter replays the mist, and Start again returns to the first view. The small motion toggle freezes ambient movement and switches directly between shots. The system reduced-motion preference is respected. Automatic bottle rotation is opt-in. English and Arabic share the same scene and the language is saved locally.

- React, TypeScript and Vite handle the page. Edit copy and verified links in src/data.ts and layouts in src/style.css. The scroll positions in src/main.tsx drive the camera and bottle in src/Scene.tsx.
- Edit the scroll path, gravity curve, camera angles and framing in src/flight.ts. The camera tracks a descending bottle through the three fragrance notes. The illuminated dust and the contact ripple live in src/Depth.tsx. The motion control skips this continuous animation.
- Three.js and React Three Fiber draw the bottle on demand. Edit the ingredient meshes and mist in src/Accents.tsx. Edit the rounded body, cap, label canvas and transforms in src/Scene.tsx. Keep body dimensions and label bounds in sync with src/glass.glsl. The shader approximates an internal amber reservoir, absorption and studio reflections.
- src/Silk.tsx displaces a textured mesh on capable devices. CSS provides lighter motion on other devices. The silk, bergamot, jasmine and amber backgrounds were generated for ATHIRA using OpenAI ImageGen. The crossfade follows fractional scroll progress in src/Atmosphere.tsx. The moving light, dew, petals and embers are defined in src/atmosphere.css. Bottle geometry and ingredient graphics are procedural.
- After design changes capture the transparent viewer at the opening and three design anchors with the world, orbit, mask and shadow hidden. Replace public/bottle.webp and public/detail0.webp through detail2.webp. These renders also serve as WebGL fallbacks.
- Fontsource supplies local Cormorant Garamond, Inter and IBM Plex Sans Arabic. Font and Lucide notices are in public/licenses. No external font or model requests are needed.

## Deployment

The GitHub Pages workflow builds main with Node.js 24 and deploys dist. For a fork, choose GitHub Actions under Settings → Pages. On Vercel, use the Vite preset with `npm run build` and the `dist` output directory. Relative assets and fragment links work both at the domain root and under /ATHIRA/.
