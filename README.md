# ATHIRA · أثيرة

![ATHIRA V2 in a desktop browser](./preview.webp)

A personal interactive fragrance concept by Mohammed Zomlot. Each of the five eaux de parfum has a distinctive profile, cap, foil, colour and light response. The camera moves through Gold, Ocean, Rose, Emerald and Noir before the collection comes together on dark marble.

## معاينة الإصدار الثاني

افتح ملف `ATHIRA-V2.html` مباشرة في المتصفح. مرّر للتحكّم في مسار الكاميرا حول الزجاجة، أو اختر واحدًا من الفصول الستة من القائمة. لمشاهدة الرحلة تلقائيًا، اختر «شاهد الفيلم» أو رمز التشغيل أعلى الشاشة. يمكنك إيقاف الفيلم مؤقتًا ومتابعته، أو التمرير في أي لحظة لاستعادة التحكّم من اللقطة الحالية.

فعّل الصوت من رمز الموجة، أو خفّف الحركة من القائمة. اضغط على الزجاجة لفحصها بالسحب والتقريب بإصبعين أو بأزرار الزوايا. على الأجهزة التي لا تدعم العرض ثلاثي الأبعاد يظهر معرض للقطات الجاهزة. الفيديو المرفق معاينة قصيرة صامتة، والتجربة التفاعلية الكاملة داخل الموقع.

تضمّ المجموعة خمسة عطور مقترحة، ذهب ومحيط وورد وزمرّد وليل. افتح العطر الذي تريده من القائمة أو بالتمرير. في العرض ثلاثي الأبعاد، اضغط على الغطاء لرفعه ثم على البخاخ لرش العطر، أو استخدم أزرار التحكم أسفل الزجاجة. في مشهد الختام، اختر زجاجة لفتحها أو اضغط «قارن العطور» وحدّد عطرين لمقارنة الافتتاحية والقلب والقاعدة.

من «القائمة» يمكنك تشغيل «وضع السينما» للتمرير بحرية وإخفاء النصوص، ثم العودة بزر العين أو Escape. على الهاتف المتوافق، يتيح زر الإمالة تحريك منظور الزجاجة. يعتمد ذلك على إذن الجهاز ودعم المتصفح وقد يتطلب اتصال HTTPS. تبقى قراءات الهاتف داخل المتصفح. جرّب لمس خلفية المحيط، أو اسحب الغطاء في وضع 360° ثم اضغط مطولًا على البخاخ.

افتح «اكتشف عطرك» من القائمة. أجب عن ثلاثة أسئلة لاختيار العطر وعرض مشهده أو مشاركة النتيجة. تبقى الاختيارات محلية، ويُشارك النص فقط عند فتح الملف مباشرة أو معاينته على هذا الجهاز. لا يُضاف رابط المشهد إلا على عنوان HTTPS قابل للمشاركة.

## Run a local copy

Use Node.js 24 and npm. Extract this archive and open a terminal in the directory containing package.json.

```sh
npm ci
npm test
npm run dev
```

Open the address printed by Vite. The development preview uses React, TypeScript, Vite, Three.js, React Three Fiber and GSAP. No backend, credentials or external asset requests are needed.

For a production build and a local preview use

```sh
npm run build
npm run preview
```

To make a single self-contained file for offline viewing, run `npm run offline`. It writes `ATHIRA-V2.html` in this directory. The ordinary production build loads the interactive viewer separately. The standalone export embeds the same scripts, fonts, images and notices.

## Repository

Use the files in this archive to reproduce V2. [The public repository](https://github.com/MohammedZomlot2007/ATHIRA) tracks the published version and can differ from this review copy.

## Explore

- Native scrolling drives all six chapters. The first five introduce the fragrances. The last presents a bottle selector and an interactive comparison of any two formulas. The full-screen menu jumps to a chapter. The reduced-motion setting uses a separate still composition for each stop.
- Choose **Play film** or the play icon in the header to start the automatic camera journey. It enters fullscreen when supported. Pause and resume with the player controls. Escape, a wheel gesture or a swipe returns to manual scrolling at the current shot. The camera moves in for a macro of the engraved wordmark, over the cap, beneath the flacon and around the suspended droplets before landing on marble.
- Click or tap the bottle for free inspection. Drag to orbit. Pinch or use the mouse wheel to zoom. The arrow keys rotate the camera. The plus and minus keys adjust zoom. Home resets the view and Escape exits. The six view buttons frame the front, sides, back, cap and base. Auto-rotation starts only on request. Lift the cap by clicking or dragging, then tap or hold the nozzle to spray. Drag the cap back to close it. The on-screen buttons provide equivalent keyboard and touch controls. Without WebGL the same chapter sequence is available with a still gallery for inspection.
- Choose **Cinema mode** from the menu for a clean, scroll-controlled view. Use the eye or Escape to leave. Motion sensors on compatible phones are opt-in. Tap the Ocean backdrop for a ripple.
- **Find your scent** asks three questions. Two matching answers win. When they disagree, the chosen note decides. Share opens the device share sheet if available, with a copy option for other browsers. No answers or sensor readings are stored.
- Sound is synthesized locally after opt-in. Its stereo position follows the lens. Each edition has a chord and a separate filtered stereo soundscape. The water crossing, spray and marble contact trigger individual sounds. Pausing the film also suspends its sound.
- The language selection persists locally when browser storage is available. Arabic switches the layout to RTL and preserves the printed Latin wordmark.

## Edit the experience

| File | Contents |
| --- | --- |
| `src/data.ts` | Arabic and English scene titles, descriptions, chapter labels, credits and links |
| `src/collection.ts` and `src/Compare.tsx` | Optical coefficients, foil, bottle names, the lineup and the comparison dialog |
| `src/immersed.ts` | Full-frame caustics and bubbles during the four passages through liquid |
| `src/Atomizer.tsx` | Removable lid, picking the nozzle and spray particles |
| `src/cuts.ts` | Profiles, crystal lofts, foil dimensions and cap sizes for the five bottles |
| `src/Finder.tsx` and `src/match.ts` | Bilingual questions, local scoring, linked results and sharing |
| `src/interaction.ts` | Device orientation and pointer behaviour |
| `src/flight.ts` | Normalized shot clock, fall, suspended interval, landing and camera splines |
| `src/Scene.tsx` and `src/glass.glsl` | Mesh materials, optical model, HDR lookup and camera |
| `src/Cinema.tsx` and `src/cinema.css` | GSAP timing per shot, fullscreen controls, pause and scroll handover |
| `src/Garden.tsx` and `src/Botanicals.tsx` | Water surface, crest, droplets, bergamot, leaves, petals and violet plume |
| `src/light.ts` and `scripts/lighting.mjs` | Opening animation and generation of a reflection map from the five backdrops |
| `src/atmosphere.ts` and `src/Sound.tsx` | Parallax particles and sound design |
| `src/Inspect.tsx` | Orbit controls, close-up descriptions and inspection angles |
| `src/main.tsx` and `src/style.css` | Browser scroll mapping, framing, responsive typography and overlays |
| `src/film.ts` | Twenty WebP sheets with 320 pre-rendered frames and six stills |
| `scripts/flacon.py` | Blender geometry, gold typography, cap, studio setup and GLB export |

The viewer reduces resolution when scrolling frames repeatedly run long. If the device is still struggling it switches to the pre-rendered sequence, keeping manual inspection available. The WebGL version uses a faceted glass mesh with a shader-defined inner reservoir and an HDR studio light. The imagery combines authored 3D objects with atmospheric image plates and procedural lighting. Refracted light samples a shared background map. The liquid passages combine close camera movement with a full-frame canvas effect. The waves, drop trajectories and liquid surface use analytical animation. The final lineup uses five isolated renders of the live material, each linked to inspection. No fluid solver runs in the browser.

## Rebuild the artwork

The Blender file holds the original flacon geometry. The extra profiles, five finishes, engravings and interactive atomizer are applied at runtime. The shipped artwork is ready to use. These steps are optional and overwrite generated assets in your working copy. Back up your edited art first. If you change any of the five fragrance backgrounds, install Sharp as in step 2 and run `node scripts/lighting.mjs` before rendering the fallback sequence.

1. Run `npm ci`. From this directory use Blender 5.2 with `blender --background --factory-startup --python scripts/flacon.py`. The generator uses installed fonts and Blender’s bundled studio environment. It writes `art/flacon.glb`, `art/studio.bin`, and a packed `flacon.blend` plus `jewel.png` one directory above the project. If you edit the packed file directly, export the bottle meshes only, preserving object names, scale, orientation and transforms. Update the reservoir dimensions in the shader if the shape changes.
2. After changing geometry, lighting, shaders or the camera, rebuild the fallback imagery. Install optional tools locally with `npm install --no-save --package-lock=false playwright sharp`. Set `CHROME_PATH` to a local Chrome executable or install Chromium with `npx playwright install chromium`. Then run `node scripts/bake.mjs`. The render uses a temporary loopback Vite server. The static site requires none of these tools.
3. Run `npm test` and `npm run build`. With Playwright installed, run `node scripts/playback.mjs` to check pause, resume, all six chapters, fullscreen exit and wheel handover. Compare the six chapter anchors in both languages. Check the desktop and phone views with and without WebGL.

## Static hosting

Vite uses relative asset paths. Publish the contents of `dist/` for a root site or a repository subpath such as `/ATHIRA/`. GitHub Pages can use the included Actions workflow on the main branch when Pages is configured for Actions. Vercel can use the Vite preset with `npm run build` and `dist`. Running a local build does not publish it.

## Assets

The Blender model and render sequence were created for ATHIRA. The six atmospheric plates were generated for this project with OpenAI image generation. The studio environment uses Greg Zaal’s CC0 lighting from Poly Haven as bundled with Blender. See `public/licenses/` for the studio attribution, Cormorant Garamond, Inter, IBM Plex Sans Arabic, Lucide, GSAP and runtime notices. The portfolio link points to [Mohammed Zomlot](https://mohammed-zomlot-portfolio-pi.vercel.app/).

