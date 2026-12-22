/**
 * Kroma Prisma Engine (v1.3) — Demo Stress-Test del Crítico Visual Híbrido
 * + Guardrail Anti-Cliché IA + Auto-Reparación de 2 Niveles (Micro-Parche & Re-Arquitectura).
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { exportSceneAssets } from "./compiler/exporter.ts";
import type { SceneGraph } from "./contracts/scene.ts";
import { FORMAT_PROFILES } from "./layout/layoutSolver.ts";
import { runTwoTierAutoRepair } from "./qa/twoTierRepair.ts";

const OUT_DIR = path.resolve("out/v13-hybrid-qa");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.3 — Crítico Visual Híbrido & Auto-Reparación 2 Niveles ===\n");

// Extraer Brand DNA real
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

const profile = FORMAT_PROFILES.ig_post_portrait;

// Construir una escena intencionalmente "Cliché IA Neón SaaS" + colisión + bajo contraste
const brokenAiClicheScene: SceneGraph = {
  schemaVersion: "1.0",
  sceneId: "torture_ai_cliche_01",
  brandId: brand.brandId,
  brandVersion: brand.version,
  layoutId: "generic_dark_neon_card",
  format: "ig_post_portrait",
  polarity: "dark",
  seed: 1301,
  artboard: {
    width: profile.width,
    height: profile.height,
    backgroundColor: "#0c0a24", // Fondo azul-violeta SaaS cliché
    safeZone: profile.safeZone,
    grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: profile.safeZone },
  },
  nodes: [
    {
      id: "neon_card_1",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: 80, y: 200, w: 920, h: 860 },
      fill: "#171142",
      stroke: "#00f0ff", // Neón cian cliché
      strokeWidth: 4,
      radius: 28,
    },
    {
      id: "neon_badge",
      type: "shape",
      role: "decoration",
      priority: 2,
      zIndex: 3,
      shape: "rect",
      rect: { x: 130, y: 260, w: 340, h: 64 },
      fill: "#a855f7", // Violeta neón cliché
      radius: 32,
    },
    {
      id: "cliche_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: 130, y: 380, w: 820, h: 120 },
      text: "Café de Especialidad & Brunch",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 44, // Jerarquía plana!
        minFontSize: 32,
        maxFontSize: 48,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0,
        color: "#00f0ff", // Texto neón cian
        align: "left",
        maxLines: 2,
      },
    },
    {
      id: "cliche_body_colliding",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 10,
      // Colisiona intencionalmente con cliche_headline!
      rect: { x: 130, y: 455, w: 820, h: 140 },
      text: "Espresso recién molido, pastelería artesanal y desayunos todos los días desde las 7am en Pampatar.",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 32,
        minFontSize: 24,
        maxFontSize: 34,
        fontWeight: 400,
        lineHeight: 1.35,
        letterSpacingEm: 0,
        color: "#8b5cf6", // Bajo contraste morado neón
        align: "left",
        maxLines: 3,
      },
    },
    {
      id: "cliche_price",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      rect: { x: 130, y: 740, w: 400, h: 90 },
      text: "$11 · Bs. 673,20",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 42,
        minFontSize: 28,
        maxFontSize: 48,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: "#e879f9", // Fucsia neón
        align: "left",
        maxLines: 1,
      },
    },
  ],
  metadata: {
    createdAt: new Date().toISOString(),
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
  },
};

// Exportar el ANTES (cliché roto)
const expBefore = exportSceneAssets({
  scene: brokenAiClicheScene,
  outDir: OUT_DIR,
  fileBaseName: "01-BEFORE-cliche-ia-roto",
});

// CASO 1: Nivel 1 (Micro-parches sin fallback -> sanitiza neón + repara colisión y contraste)
console.log("--- Caso 1: Nivel 1 (Micro-Parches + Guardrail Anti-Cliché IA) ---");
const tier1Res = runTwoTierAutoRepair({
  scene: brokenAiClicheScene,
  brand,
  workDir: path.join(OUT_DIR, "audit-t1"),
  tag: "case1",
});
const expTier1 = exportSceneAssets({
  scene: tier1Res.finalScene,
  outDir: OUT_DIR,
  fileBaseName: "02-AFTER-tier1-micro-patch",
});
console.log(
  `  Antes: overall=${tier1Res.initialAudit.overallScore}/100 (math=${tier1Res.initialAudit.mathReport.score}, antiCliche=${tier1Res.initialAudit.antiCliche.score}, pixel=${tier1Res.initialAudit.pixelAudit.pixelScore})`
);
console.log(
  `  Después (${tier1Res.tierUsed}): overall=${tier1Res.finalAudit.overallScore}/100 (math=${tier1Res.finalAudit.mathReport.score}, antiCliche=${tier1Res.finalAudit.antiCliche.score}, pixel=${tier1Res.finalAudit.pixelAudit.pixelScore})`
);
for (const a of tier1Res.actionsTaken) console.log(`    • ${a}`);

// CASO 2: Nivel 2 (Re-Arquitectura Automática con foto real -> migra de cliché roto a Editorial Fotográfico 100/100)
console.log("\n--- Caso 2: Nivel 2 (Re-Arquitectura Automática -> Editorial Fotográfico) ---");
const tier2Res = runTwoTierAutoRepair({
  scene: brokenAiClicheScene,
  brand,
  fallbackBrief: {
    kicker: "BRUNCH & CAFÉ",
    headline: "Café de especialidad & brunch",
    subheadline: "Espresso recién molido y pastelería artesanal · Desde las 7am en Pampatar",
    schedule: "Todos los días · 7am a 1pm · Pampatar",
    priceUsd: 11,
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
    photoPath: path.resolve("assets/stock/coffee.jpg"),
  },
  workDir: path.join(OUT_DIR, "audit-t2"),
  tag: "case2",
});
const expTier2 = exportSceneAssets({
  scene: tier2Res.finalScene,
  outDir: OUT_DIR,
  fileBaseName: "03-AFTER-tier2-re-architecture",
});
console.log(
  `  Antes: overall=${tier2Res.initialAudit.overallScore}/100 (math=${tier2Res.initialAudit.mathReport.score}, antiCliche=${tier2Res.initialAudit.antiCliche.score}, pixel=${tier2Res.initialAudit.pixelAudit.pixelScore})`
);
console.log(
  `  Después (${tier2Res.tierUsed}): overall=${tier2Res.finalAudit.overallScore}/100 (math=${tier2Res.finalAudit.mathReport.score}, antiCliche=${tier2Res.finalAudit.antiCliche.score}, pixel=${tier2Res.finalAudit.pixelAudit.pixelScore})`
);
console.log(
  `  Centro óptico real (CV): x=${tier2Res.finalAudit.pixelAudit.opticalCenter.x}, y=${tier2Res.finalAudit.pixelAudit.opticalCenter.y} | cuadrantes=${JSON.stringify(tier2Res.finalAudit.pixelAudit.quadrantWeights)}`
);
for (const a of tier2Res.actionsTaken) console.log(`    • ${a}`);

// Generar comparativa lado a lado: ANTES (Cliché IA roto) vs NIVEL 1 vs NIVEL 2
const compPath = path.join(OUT_DIR, "00-COMPARATIVA-before-tier1-tier2.png");
execFileSync("python3", [
  "-c",
  `
import sys
from PIL import Image
imgs = [Image.open(p).convert("RGB").resize((540, 675), Image.Resampling.LANCZOS) for p in sys.argv[2:]]
pad = 24
out = Image.new("RGB", (len(imgs) * 540 + (len(imgs) + 1) * pad, 675 + pad * 2), (24, 24, 26))
for i, im in enumerate(imgs):
    out.paste(im, (pad + i * (540 + pad), pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
  compPath,
  expBefore.pngPath!,
  expTier1.pngPath!,
  expTier2.pngPath!,
]);
console.log(`\n🖼 Comparativa generada -> ${path.basename(compPath)}`);
