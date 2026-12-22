/**
 * Kroma Prisma Engine (v2.3) — Demo Motion Graphics 2.0 (Reel Multi-Escena 9:16):
 *   Escena 1 (0–1.8s): Gancho fotográfico Ken Burns + titular cinético
 *   Escena 2 (1.8–3.8s): Slide-up oferta con contador animado ($0 -> $16)
 *   Escena 3 (3.8–5.4s): Cross-fade cierre elegante Art Deco + contacto + BCV
 */

import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { buildSwissPosterPromo } from "./layout/archetypes.ts";
import { buildArtDecoNightlifePoster } from "./layout/archetypesV3.ts";
import { buildSmartAdaptedPhotoPoster } from "./layout/photoSmartArchetype.ts";
import { exportMultiSceneReel } from "./motion/multiSceneReelDirector.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v23-motion-v2");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v2.3 — Motion Graphics 2.0 (Reel Multi-Escena 9:16) ===\n");

const { brand } = extractBrandDNA({
  brandId: "fuego-y-sal",
  name: "Fuego & Sal",
  tagline: "Sushi Bar & Coctelería de Autor",
  industry: "gastronomia",
  logoPath: path.resolve("out/v08-brand-dna/whatsapp-logo-fuego-y-sal.jpg"),
  contact: {
    instagram: "@fuegoysal.mgta",
    whatsapp: "+58 412-555-8821",
    city: "Pampatar, Margarita",
  },
  assetsOutDir: path.join(OUT_DIR, "brand-work"),
});

// Escena 1: Gancho fotográfico 9:16
const scene1 = autoRepairScene(
  buildSmartAdaptedPhotoPoster({
    brand,
    rawPhotoPath: path.resolve("assets/stock/sushi.jpg"),
    format: "ig_story",
    kicker: "VIERNES EN PAMPATAR",
    headline: "Sushi & Coctelería",
    subheadline: "Pesca local, brasa marina y barra en vivo frente al mar.",
    priceUsd: 16,
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
    workDir: path.join(OUT_DIR, "s1-work"),
  }).scene,
  2
).scene;

// Escena 2: Oferta Suiza 9:16 con contador cinético animado (0% -> 30% OFF)
const scene2 = autoRepairScene(
  buildSwissPosterPromo({
    brand,
    format: "ig_story",
    kicker: "PROMO EXCLUSIVA",
    heroStat: "30% OFF",
    headline: "En rolls especiales",
    body: "Válido en barra y terraza de 6pm a 11pm. Precios en $ y Bs. a tasa BCV.",
    priceUsd: 16,
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
    schedule: "Viernes · 6pm a 11pm · Pampatar",
  }),
  2
).scene;

// Escena 3: Cierre Nocturno Art Deco 9:16
const scene3 = autoRepairScene(
  buildArtDecoNightlifePoster({
    brand,
    format: "ig_story",
    kicker: "RESERVA TU MESA",
    headline: "TE ESPERAMOS HOY",
    subtitle: "Fuego & Sal · Terraza frente al mar",
    highlights: ["VIERNES Y SÁBADOS · 6PM A 12AM", "RESERVA POR WHATSAPP", "PAMPATAR, MARGARITA"],
    priceUsd: 16,
    priceLabel: "ROLLS DESDE",
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
  }),
  2
).scene;

const reel = exportMultiSceneReel({
  outDir: OUT_DIR,
  fileBaseName: "01-reel-multiescena-9x16-fuego-y-sal",
  fps: 16,
  renderWidth: 540,
  cues: [
    { scene: scene1, durationSec: 1.6, transitionIn: "none" },
    {
      scene: scene2,
      durationSec: 1.8,
      transitionIn: "slide_up",
      counterNodeId: "swiss_hero_stat",
      counterTargetNumber: 30,
      counterSuffix: "% OFF",
    },
    { scene: scene3, durationSec: 1.6, transitionIn: "fade" },
  ],
});

const kb = Math.round(fs.statSync(reel.mp4Path).size / 1024);
console.log(
  `  🎬 Reel Multi-Escena MP4 generado en ${reel.elapsedMs}ms: ${path.basename(reel.mp4Path)} (${kb} KB, ${reel.frameCount} frames @ ${reel.fps}fps, ${reel.totalDurationSec}s)`
);
console.log(`  🎞 Storyboard 6 keyframes -> ${path.basename(reel.storyboardPngPath)}`);
