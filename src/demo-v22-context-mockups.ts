/**
 * Kroma Prisma Engine (v2.2) — Demo de Mockups Fotorrealistas en Contexto 3D:
 *  1. iPhone Pro mostrando el flyer de audífonos en Instagram
 *  2. Menú Letterpress impreso en cartulina gruesa en perspectiva 3D sobre mesa de madera
 *  3. Afiche Gold Foil enmarcado con paspartú y cristal en pared de galería
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { renderContextMockups } from "./mockups/contextMockupEngine.ts";

const OUT_DIR = path.resolve("out/v22-context-mockups");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v2.2 — Mockups Fotorrealistas en Contexto 3D ===\n");

const t0 = performance.now();
const outputs = await renderContextMockups([
  {
    artworkPngPath: path.resolve("out/v19-relighting-data/02-audio-light-iceblue-right.png"),
    outMockupPngPath: path.join(OUT_DIR, "01-mockup-iphone-instagram.png"),
    kind: "iphone_instagram",
    brandHandle: "@kromaaudiolab.ve",
    brandLocation: "Porlamar, Margarita",
    accentHex: "#0ea5e9",
  },
  {
    artworkPngPath: path.resolve("out/v17-chromium-finishes/03-letterpress-cotton-menu.png"),
    outMockupPngPath: path.join(OUT_DIR, "02-mockup-mesa-menu-3d.png"),
    kind: "table_menu_3d",
  },
  {
    artworkPngPath: path.resolve("out/v17-chromium-finishes/01-gold-foil-gala.png"),
    outMockupPngPath: path.join(OUT_DIR, "03-mockup-galeria-marco.png"),
    kind: "gallery_frame",
  },
]);

const elapsed = Math.round(performance.now() - t0);
console.log(`  ✅ 3 Mockups 3D renderizados en ${elapsed}ms:`);
for (const p of outputs) console.log(`    • ${path.basename(p)}`);

// Comparativa 3-en-1
const stripPath = path.join(OUT_DIR, "00-MOCKUPS-CONTEXTO-v22.png");
execFileSync("python3", [
  "-c",
  `
import sys
from PIL import Image
imgs = [Image.open(p).convert("RGB").resize((600, 600), Image.Resampling.LANCZOS) for p in sys.argv[2:]]
pad = 20
out = Image.new("RGB", (len(imgs)*600 + (len(imgs)+1)*pad, 600 + pad*2), (18, 18, 20))
for i, im in enumerate(imgs):
    out.paste(im, (pad + i*(600+pad), pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
  stripPath,
  ...outputs,
]);
console.log(`\n🖼 Comparativa Mockups 3D -> ${path.basename(stripPath)}`);
