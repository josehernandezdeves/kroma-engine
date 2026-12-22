/**
 * Suite de Verificación v0.9 — Inteligencia Fotográfica (CV) & Storage 2 Niveles
 * Prueba:
 *   1. Saliency Map + Smart Crop + Color Harmonization + Scrim medido píxel a píxel
 *   2. Optimización real en 2 niveles: Master AVIF q78 + Thumbnail WebP 400px + SHA-256
 *   3. Renderiza 3 piezas auto-adaptadas (4:5 brillante, 9:16 comida, 1:1 sneaker) con QA 100/100!
 */

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  analyzePhotoSaliency,
  autoRepairScene,
  exportSceneAssets,
  extractBrandDNA,
  optimizeAssetTwoTier,
} from "./index.ts";
import { buildSmartAdaptedPhotoPoster } from "./layout/photoSmartArchetype.ts";

const stock = (f: string) => join(process.cwd(), "assets/stock", f);
const logo = (f: string) => join(process.cwd(), "assets/logos", f);
const outDir = join(process.cwd(), "out/v09-photo-intel");
const workDir = join(outDir, "_smartcrops");
const storageDir = join(outDir, "supabase-2tier-sim");
mkdirSync(workDir, { recursive: true });
mkdirSync(storageDir, { recursive: true });

console.log("=== 1. BENCHMARK DE ALMACENAMIENTO 2 NIVELES (AVIF MASTER + WEBP 400PX) ===");
const stockSample = ["coffee.jpg", "fashion.jpg", "sushi.jpg", "porsche.jpg"];
for (const file of stockSample) {
  const full = stock(file);
  const sal = analyzePhotoSaliency(full);
  const opt = optimizeAssetTwoTier({ sourcePath: full, outDir: storageDir, hasAlpha: false });
  console.log(
    `[${file}] focal=(${sal.focalPoint.x}, ${sal.focalPoint.y}) lum=${sal.meanLuminance} std=${sal.luminanceStd} | orig=${(opt.originalBytes / 1024).toFixed(1)}KB -> master(${opt.masterCodec})=${(opt.masterBytes / 1024).toFixed(1)}KB (${opt.savingsPercent}% ahorro) | thumb400=${(opt.thumbBytes / 1024).toFixed(1)}KB | sha=${opt.sha256}`
  );
}

console.log("\n=== 2. POSTERS AUTO-ADAPTADOS POR CV (SMART CROP + SCRIM PIXEL-EXACTO) ===");

// Caso A: Foto brillante/colorida (fashion.jpg) + Brand DNA extraído de Zara
const zaraDna = extractBrandDNA({
  brandId: "zara-v09",
  name: "Zara Studio",
  industry: "retail",
  logoPath: logo("zara-ink.svg"),
  contact: { instagram: "@zara", city: "Costa Azul" },
  assetsOutDir: join(workDir, "zara-logos"),
}).brand;

const resFashion = buildSmartAdaptedPhotoPoster({
  brand: zaraDna,
  rawPhotoPath: stock("fashion.jpg"),
  logoSvgPath: logo("zara-ink.svg"),
  format: "ig_post_portrait",
  kicker: "COLECCIÓN CÁPSULA · 2026",
  headline: "Verano sin\nreglas.",
  subheadline: "Lino ligero, rayas náuticas y cortes fluidos para el trópico.",
  priceUsd: 59,
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  workDir,
});

// Caso B: Foto gastronómica (sushi.jpg) en IG Story 9:16 + Brand DNA de Fuego & Sal
const gastroDna = extractBrandDNA({
  brandId: "kobo-v09",
  name: "Kōbō Omakase",
  industry: "gastronomia",
  logoPath: join(process.cwd(), "out/v08-brand-dna/whatsapp-logo-fuego-y-sal.jpg"),
  contact: { instagram: "@kobobar.mgta", city: "Pampatar" },
  assetsOutDir: join(workDir, "kobo-logos"),
}).brand;

const resSushi = buildSmartAdaptedPhotoPoster({
  brand: gastroDna,
  rawPhotoPath: stock("sushi.jpg"),
  format: "ig_story",
  kicker: "BARRA OMAKASE · 8 PUESTOS",
  headline: "Pesca fresca\ndel día.",
  subheadline: "Diez tiempos preparados frente a ti con ingredientes de la isla.",
  priceUsd: 48,
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  workDir,
});

// Caso C: Foto oscura/dramática (porsche.jpg) en Square 1:1
const porscheDna = extractBrandDNA({
  brandId: "porsche-v09",
  name: "Porsche Club",
  industry: "tecnologia",
  logoPath: logo("porsche-white.svg"),
  contact: { instagram: "@porscheclub.ve", city: "Caracas" },
  assetsOutDir: join(workDir, "porsche-logos"),
}).brand;

const resPorsche = buildSmartAdaptedPhotoPoster({
  brand: porscheDna,
  rawPhotoPath: stock("porsche.jpg"),
  logoSvgPath: logo("porsche-white.svg"),
  format: "ig_post_square",
  kicker: "NIGHT DRIVE · 2026",
  headline: "Pura ingeniería.",
  subheadline: "Encuentro nocturno de deportivos y telemetría en pista.",
  priceUsd: 180,
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  workDir,
});

const runs = [
  { name: "v09-01-zara-smart-4x5", res: resFashion },
  { name: "v09-02-kobo-smart-story-9x16", res: resSushi },
  { name: "v09-03-porsche-smart-1x1", res: resPorsche },
];

for (const run of runs) {
  const { scene, report, repairs } = autoRepairScene(run.res.scene, 2);
  exportSceneAssets({ scene, outDir, fileBaseName: run.name, pngScale: 1.25 });
  console.log(
    `[${run.name}] focal=(${run.res.saliency.focalPoint.x},${run.res.saliency.focalPoint.y}) topScrim=${run.res.topLegibility.recommendedScrimOpacity} botScrim=${run.res.bottomLegibility.recommendedScrimOpacity} | QA=${report.score}/100 passed=${report.passed} collisions=${report.metrics.collisionCount} safe=${report.metrics.safeZoneViolations} repairs=${repairs.length}`
  );
  if (report.defects.length > 0) {
    console.log("  defects:", report.defects.map((d) => `${d.code}:${d.nodeIds.join("+")}`).join(", "));
  }
}
