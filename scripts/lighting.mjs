import sharp from "sharp";
const keys = ["dawn", "ocean", "rose", "emerald", "noir"];
const layers = await Promise.all(
  keys.map(async (name, i) => ({
    input: await sharp("art/" + name + ".webp")
      .resize(256, 128)
      .blur(1.5)
      .png()
      .toBuffer(),
    left: 0,
    top: i * 128,
  })),
);
await sharp({
  create: { width: 256, height: 640, channels: 3, background: "#000" },
})
  .composite(layers)
  .webp({ quality: 92 })
  .toFile("art/lightcards.webp");
