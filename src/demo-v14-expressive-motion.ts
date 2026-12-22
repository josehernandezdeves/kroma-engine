/**
 * Kroma Prisma Engine (v1.4) — Demo End-to-End:
 * 1. Knockout Editorial Poster: fotografía real DENTRO de letras monumentales + sello circular <textPath>
 * 2. Artisanal Curved Seal Poster: texto arqueado <textPath> sobre medallón fotográfico circular
 * 3. Motion Stills / Reel 9:16 (MP4 H.264 real con ffmpeg + storyboard de 4 fotogramas clave)
 */

import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { exportSceneAssets } from "./compiler/exporter.ts";
import {
  buildCurvedSealArtisanalPoster,
  buildKnockoutEditorialPoster,
} from "./layout/expressiveArchetypes.ts";
import { buildSmartAdaptedPhotoPoster } from "./layout/photoSmartArchetype.ts";
import { exportMotionReel } from "./motion/motionReelEngine.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v14-expressive-motion");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.4 — Tipografía Expresiva & Motion Reels 9:16 ===\n");

// Extraer Brand DNA real de Fuego & Sal
const logoJpg = path.resolve("out/v08-brand-dna/whatsapp-logo-fuego-y-sal.jpg");
const { brand } = extractBrandDNA({
  brandId: "fuego-y-sal",
  name: "Fuego & Sal",
  tagline: "Sushi Bar & Coctelería de Autor",
  industry: "gastronomia",
  logoPath: logoJpg,
  contact: {
    instagram: "@fuegoysal.mgta",
    whatsapp: "+58 412-555-8821",
    city: "Pampatar, Margarita",
  },
  assetsOutDir: path.join(OUT_DIR, "brand-work"),
});

// 1. Knockout Editorial Poster (Fotografía dentro de letras + Sello circular <textPath>)
console.log("--- 1. Knockout Editorial Poster (Foto dentro de letras + Sello Circular) ---");
const koRaw = buildKnockoutEditorialPoster({
  brand,
  format: "ig_post_portrait",
  knockoutWordTop: "FUEGO",
  knockoutWordBottom: "& SAL",
  sealText: "★ PAMPATAR · MARGARITA · EDICIÓN 2026 ",
  subtitle: "Noche de sushi, brasa marina y coctelería de autor.",
  schedule: "Viernes & Sábados · 6pm a 11pm · Pampatar",
  priceUsd: 16,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  photoPath: path.resolve("assets/stock/sushi.jpg"),
  workDir: path.join(OUT_DIR, "ko-work"),
});
const koRep = autoRepairScene(koRaw, 2);
const expKo = exportSceneAssets({
  scene: koRep.scene,
  outDir: OUT_DIR,
  fileBaseName: "01-knockout-editorial-fuego-y-sal",
});
console.log(
  `  ${koRep.report.score === 100 ? "✅" : "⚠"} 01-knockout-editorial QA=${koRep.report.score}/100 (col=${koRep.report.metrics.collisionCount}, safe=${koRep.report.metrics.safeZoneViolations}) -> ${path.basename(expKo.pngPath ?? "")}`
);
for (const d of koRep.report.defects) console.log(`      ⚠ [${d.severity}] ${d.code}: ${d.message}`);

// 2. Artisanal Curved Seal Poster (Texto arqueado <textPath> + Medallón fotográfico circular)
console.log("\n--- 2. Artisanal Curved Seal Poster (Texto Curvo + Medallón Circular) ---");
const csRaw = buildCurvedSealArtisanalPoster({
  brand,
  format: "ig_post_portrait",
  archedTitle: "COCTELERÍA DE AUTOR · PAMPATAR",
  headline: "Sunset Rituals",
  subheadline: "Destilados botánicos, humo de cedro y cítricos de la isla.",
  priceUsd: 12,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  photoPath: path.resolve("assets/stock/cocktail.jpg"),
  workDir: path.join(OUT_DIR, "cs-work"),
});
const csRep = autoRepairScene(csRaw, 2);
const expCs = exportSceneAssets({
  scene: csRep.scene,
  outDir: OUT_DIR,
  fileBaseName: "02-curved-seal-sunset-rituals",
});
console.log(
  `  ${csRep.report.score === 100 ? "✅" : "⚠"} 02-curved-seal QA=${csRep.report.score}/100 (col=${csRep.report.metrics.collisionCount}, safe=${csRep.report.metrics.safeZoneViolations}) -> ${path.basename(expCs.pngPath ?? "")}`
);
for (const d of csRep.report.defects) console.log(`      ⚠ [${d.severity}] ${d.code}: ${d.message}`);

// 3. Motion Still / Reel Vertical 9:16 (Video MP4 H.264 real con ffmpeg)
console.log("\n--- 3. Motion Reel 9:16 (Video MP4 H.264 real + Storyboard 4 keyframes) ---");
const storyRaw = buildSmartAdaptedPhotoPoster({
  brand,
  rawPhotoPath: path.resolve("assets/stock/cocktail.jpg"),
  format: "ig_story",
  kicker: "REEL DE VIERNES",
  headline: "Coctelería de autor al atardecer",
  subheadline: "2×1 en cócteles de la casa · Jueves a Domingo en Pampatar",
  priceUsd: 12,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  workDir: path.join(OUT_DIR, "reel-work"),
}).scene;
const storyRep = autoRepairScene(storyRaw, 2);

const reel = exportMotionReel({
  scene: storyRep.scene,
  outDir: OUT_DIR,
  fileBaseName: "03-motion-reel-9x16-sunset",
  durationSec: 2.5,
  fps: 18,
  renderWidth: 540,
});
const mp4Kb = Math.round(fs.statSync(reel.mp4Path).size / 1024);
console.log(
  `  🎬 Video MP4 generado en ${reel.elapsedMs}ms: ${path.basename(reel.mp4Path)} (${mp4Kb} KB, ${reel.frameCount} frames @ ${reel.fps}fps, ${reel.durationSec}s)`
);
console.log(`  🎞 Storyboard 4 keyframes -> ${path.basename(reel.storyboardPngPath)}`);
