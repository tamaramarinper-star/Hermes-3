// Genera los PNG de iconos y pantallas de arranque a partir de los SVG de marca.  Uso: npm run icons
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..", "public");
const out = path.join(root, "icons");
await mkdir(out, { recursive: true });

const logo = await readFile(path.join(root, "brand-logo.svg"));
const maskable = await readFile(path.join(root, "brand-logo-maskable.svg"));

const square = async (svg, size, file) => {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(path.join(out, file));
  console.log("·", file);
};

await square(logo, 192, "icon-192.png");
await square(logo, 512, "icon-512.png");
await square(logo, 180, "apple-touch-icon.png");
await square(logo, 48, "favicon-48.png");
await square(maskable, 192, "maskable-192.png");
await square(maskable, 512, "maskable-512.png");

// Pantallas de arranque iOS: fondo de marca + logo centrado.
const splash = async (w, h, file) => {
  const mark = await sharp(logo, { density: 384 }).resize(Math.round(w * 0.22)).png().toBuffer();
  await sharp({ create: { width: w, height: h, channels: 4, background: "#F8FAFC" } })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toFile(path.join(out, file));
  console.log("·", file);
};

await splash(1170, 2532, "splash-1170x2532.png");
await splash(1290, 2796, "splash-1290x2796.png");
await splash(1536, 2048, "splash-1536x2048.png");

await writeFile(path.join(out, ".generated"), new Date().toISOString());
