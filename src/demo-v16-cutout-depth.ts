/**
 * Kroma Prisma Engine (v1.6) — Demo End-to-End:
 * 1. Text-Behind-Subject Depth Poster (Nike Sneaker cutout + shadow cast over giant typography)
 * 2. Text-Behind-Subject Studio Lamp (IKEA-style matte charcoal lamp + giant typography)
 * 3. 3D Pop-Out E-Commerce Card (Product breaking out of stage frame + cast shadow + BCV pricing)
 */

import fs from "node:fs";
import path from "node:path";
import { exportSceneAssets } from "./compiler/exporter.ts";
import type { BrandDNA } from "./contracts/brand.ts";
import {
  buildProductPopOutCardPoster,
  buildTextBehindSubjectPoster,
} from "./layout/cutoutArchetypes.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v16-cutout-depth");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.6 — Cutout Real + Sombras 2 Capas + Text-Behind-Subject ===\n");

// Marca 1: Sportwear / Sneaker Drop
const sportBrand: BrandDNA = {
  brandId: "kroma-run-lab",
  version: "1.0",
  name: "Kroma Run Lab",
  tagline: "Calzado Técnico & Running Urbano",
  industry: "fitness",
  tone: "energico",
  palette: {
    primary: "#c91e26",
    secondary: "#f0be3d",
    accent: "#c91e26",
    neutralLight: "#faf9f5",
    neutralDark: "#141210",
    ramps: {},
  },
  typography: {
    displayFamily: "Nimbus Sans",
    bodyFamily: "Noto Serif Display",
    scaleRatio: 1.333,
  },
  logos: {},
  contact: {
    instagram: "@kromarunlab.ve",
    whatsapp: "+58 414-555-0192",
    city: "Porlamar, Margarita",
  },
};

// Marca 2: Estudio de Iluminación & Hogar Nórdico
const studioBrand: BrandDNA = {
  brandId: "atelier-norte",
  version: "1.0",
  name: "Atelier Norte",
  tagline: "Iluminación Arquitectónica & Mobiliario",
  industry: "retail",
  tone: "premium",
  palette: {
    primary: "#2e4038",
    secondary: "#d8a45b",
    accent: "#2e4038",
    neutralLight: "#f6f4ef",
    neutralDark: "#141816",
    ramps: {},
  },
  typography: {
    displayFamily: "Noto Serif Display",
    bodyFamily: "Noto Sans",
    scaleRatio: 1.333,
  },
  logos: {},
  contact: {
    instagram: "@ateliernorte.ve",
    whatsapp: "+58 412-555-3304",
    city: "Pampatar, Margarita",
  },
};

const summaries: Array<{ name: string; score: number; col: number; safe: number }> = [];

// 1. Text-Behind-Subject: Audífonos Studio recortados delante de "PURE / SOUND"
console.log("--- 1. Text-Behind-Subject (Audífonos Studio + Cast Shadow sobre letras) ---");
const tbsAudio = buildTextBehindSubjectPoster({
  brand: sportBrand,
  kicker: "NEW DROP · EDICIÓN STUDIO",
  giantWordTop: "PURE",
  giantWordBottom: "SOUND",
  subheadline: "Cancelación activa de ruido y 40 horas de autonomía inalámbrica.",
  priceUsd: 129,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  rawPhotoPath: path.resolve("assets/stock/headphones.jpg"),
  cutoutTolerance: 42,
  subjectRotationDeg: -5,
  workDir: path.join(OUT_DIR, "work-audio"),
});
const rep1 = autoRepairScene(tbsAudio.scene, 2);
exportSceneAssets({ scene: rep1.scene, outDir: OUT_DIR, fileBaseName: "01-tbs-audio-depth" });
summaries.push({
  name: "01-tbs-audio-depth",
  score: rep1.report.score,
  col: rep1.report.metrics.collisionCount,
  safe: rep1.report.metrics.safeZoneViolations,
});
console.log(
  `  Cutout: ${tbsAudio.cutout.width}×${tbsAudio.cutout.height}px (fg=${tbsAudio.cutout.foregroundCoveragePct}%) | QA=${rep1.report.score}/100 (col=${rep1.report.metrics.collisionCount}, safe=${rep1.report.metrics.safeZoneViolations})`
);

// 2. Text-Behind-Subject: Lámpara nórdica delante de "NORDIC / LIGHT"
console.log("\n--- 2. Text-Behind-Subject (Lámpara Nórdica + Cast Shadow sobre letras) ---");
const tbsLamp = buildTextBehindSubjectPoster({
  brand: studioBrand,
  kicker: "COLECCIÓN STUDIO 2026",
  giantWordTop: "NORDIC",
  giantWordBottom: "LIGHT",
  subheadline: "Lámpara de pie en acero mate grafito con brazo articulado.",
  priceUsd: 89,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  rawPhotoPath: path.resolve("assets/stock/lamp.jpg"),
  cutoutTolerance: 30,
  workDir: path.join(OUT_DIR, "work-lamp-tbs"),
});
const rep2 = autoRepairScene(tbsLamp.scene, 2);
exportSceneAssets({ scene: rep2.scene, outDir: OUT_DIR, fileBaseName: "02-tbs-lamp-depth" });
summaries.push({
  name: "02-tbs-lamp-depth",
  score: rep2.report.score,
  col: rep2.report.metrics.collisionCount,
  safe: rep2.report.metrics.safeZoneViolations,
});
console.log(
  `  Cutout: ${tbsLamp.cutout.width}×${tbsLamp.cutout.height}px (fg=${tbsLamp.cutout.foregroundCoveragePct}%) | QA=${rep2.report.score}/100 (col=${rep2.report.metrics.collisionCount}, safe=${rep2.report.metrics.safeZoneViolations})`
);

// 3. 3D Pop-Out Card: Lámpara rompiendo el pedestal luminoso
console.log("\n--- 3. 3D Pop-Out Card (Producto rompiendo el marco + Sombra física) ---");
const popLamp = buildProductPopOutCardPoster({
  brand: studioBrand,
  kicker: "NUEVA LLEGADA",
  headline: "Lámpara Oslo Grafito",
  subheadline: "Acabado mate industrial, luz cálida 2700K y garantía local.",
  priceUsd: 89,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  rawPhotoPath: path.resolve("assets/stock/lamp.jpg"),
  cutoutTolerance: 30,
  workDir: path.join(OUT_DIR, "work-lamp-pop"),
});
const rep3 = autoRepairScene(popLamp.scene, 2);
exportSceneAssets({ scene: rep3.scene, outDir: OUT_DIR, fileBaseName: "03-popout-lamp-card" });
summaries.push({
  name: "03-popout-lamp-card",
  score: rep3.report.score,
  col: rep3.report.metrics.collisionCount,
  safe: rep3.report.metrics.safeZoneViolations,
});
console.log(
  `  Cutout: ${popLamp.cutout.width}×${popLamp.cutout.height}px (fg=${popLamp.cutout.foregroundCoveragePct}%) | QA=${rep3.report.score}/100 (col=${rep3.report.metrics.collisionCount}, safe=${rep3.report.metrics.safeZoneViolations})`
);

console.log("\n=== Resumen Final QA v1.6 ===");
for (const s of summaries) {
  console.log(`  ${s.score === 100 ? "✅" : "⚠"} ${s.name}: ${s.score}/100 (col=${s.col}, safe=${s.safe})`);
}
