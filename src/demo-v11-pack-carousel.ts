/**
 * Kroma Prisma Engine (v1.1) — Demo End-to-End:
 * 1. Campaign Pack Multi-Formato (5 formatos: 4:5, 9:16, 1:1, 16:9 horizontal, A5)
 * 2. Carrusel Continuo de 5 Láminas (1080×1350) + Tira panorámica de continuidad
 * 3. Menú Multi-Categoría en 2 Columnas (4 categorías, 12 ítems) + Re-render BCV en 1 clic
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { exportSceneAssets } from "./compiler/exporter.ts";
import { buildCampaignPack } from "./layout/campaignPack.ts";
import { buildSeamlessCarousel } from "./layout/carouselEngine.ts";
import { buildMultiCategoryMenu } from "./layout/multiCategoryMenu.ts";
import { updateSceneBcvRate } from "./pricing/bcvReRender.ts";
import { auditSceneQA, autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v11-pack-carousel");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.1 — Campaign Pack + Carrusel Continuo + Menú 2-Col ===\n");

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

const qaAll: Array<{ name: string; score: number; passed: boolean; col: number; safe: number }> = [];

// 1. CAMPAIGN PACK MULTI-FORMATO (5 FORMATOS)
console.log("--- 1. Campaign Pack Multi-Formato (5 formatos desde 1 brief) ---");
const pack = buildCampaignPack({
  brand,
  kicker: "SUNSET COCKTAILS",
  headline: "Coctelería de autor al atardecer",
  subheadline: "Música en vivo, terraza frente al mar y 2×1 en cócteles de la casa.",
  schedule: "Jueves a Domingo · 5pm a 11pm · Pampatar",
  priceUsd: 12,
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  photoPath: path.resolve("assets/stock/cocktail.jpg"),
  workDir: path.join(OUT_DIR, "pack-work"),
});

for (let i = 0; i < pack.length; i++) {
  const item = pack[i]!;
  const baseName = `pack-0${i + 1}-${item.format}`;
  exportSceneAssets({ scene: item.scene, outDir: OUT_DIR, fileBaseName: baseName });
  const r = item.qaReport;
  qaAll.push({
    name: baseName,
    score: r.score,
    passed: r.passed,
    col: r.metrics.collisionCount,
    safe: r.metrics.safeZoneViolations,
  });
  console.log(
    `  ${r.score === 100 ? "✅" : "⚠"} ${baseName} [${item.label}] QA=${r.score}/100 (col=${r.metrics.collisionCount}, safe=${r.metrics.safeZoneViolations})`
  );
  for (const d of r.defects) {
    console.log(`      ⚠ [${d.severity}] ${d.code}: ${d.message}`);
  }
}

// 2. CARRUSEL CONTINUO DE 5 LÁMINAS
console.log("\n--- 2. Carrusel Continuo de 5 Láminas (1080×1350) ---");
const carousel = buildSeamlessCarousel({
  brand,
  campaignTitle: "GUÍA DE VIERNES",
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  workDir: path.join(OUT_DIR, "carousel-work"),
  slides: [
    {
      kind: "cover",
      kicker: "EDICIÓN FIN DE SEMANA",
      headline: "5 razones para vivir el viernes en Pampatar",
      body: "Sushi de pesca local, barra de autor y precios transparentes en $ y Bs. BCV.",
      photoPath: path.resolve("assets/stock/sushi.jpg"),
    },
    {
      kind: "feature",
      kicker: "BARRA DE AUTOR",
      headline: "Yuzu Spritz & Ahumados",
      body: "Destilados artesanales, cítricos frescos de la isla y hielo tallado a mano.",
      priceUsd: 12,
      photoPath: path.resolve("assets/stock/cocktail.jpg"),
    },
    {
      kind: "feature",
      kicker: "PROMO EXCLUSIVA",
      highlightStat: "2×1",
      headline: "En rolls especiales de 6pm a 9pm",
      body: "Aplica en barra y terraza todos los viernes. Combina tus favoritos de pesca fresca.",
    },
    {
      kind: "feature",
      kicker: "CAVA & MARIDAJE",
      headline: "Copas seleccionadas para compartir",
      body: "Blancos minerales y espumantes servidos a temperatura exacta para realzar el sushi.",
      priceUsd: 14,
      photoPath: path.resolve("assets/stock/wine.jpg"),
    },
    {
      kind: "cta",
      kicker: "RESERVA TU MESA",
      headline: "Te esperamos esta noche frente al mar",
      body: "Viernes y Sábados de 6pm a 12am en Pampatar, Isla de Margarita. Cupos limitados en terraza.",
      ctaLabel: "RESERVAR POR WHATSAPP",
    },
  ],
});

const slidePngs: string[] = [];
for (const s of carousel) {
  const baseName = `carousel-0${s.index}-${s.kind}`;
  const exp = exportSceneAssets({ scene: s.scene, outDir: OUT_DIR, fileBaseName: baseName });
  if (exp.pngPath) slidePngs.push(exp.pngPath);
  const r = s.qaReport;
  qaAll.push({
    name: baseName,
    score: r.score,
    passed: r.passed,
    col: r.metrics.collisionCount,
    safe: r.metrics.safeZoneViolations,
  });
  console.log(
    `  ${r.score === 100 ? "✅" : "⚠"} ${baseName} (${s.index}/${s.total}) QA=${r.score}/100 (col=${r.metrics.collisionCount}, safe=${r.metrics.safeZoneViolations})`
  );
  for (const d of r.defects) {
    console.log(`      ⚠ [${d.severity}] ${d.code}: ${d.message}`);
  }
}

// Generar tira panorámica de contacto (5 slides unidos sin espacio para verificar continuidad)
const stripPath = path.join(OUT_DIR, "carousel-strip-5slides.png");
execFileSync("python3", [
  "-c",
  `
import sys
from PIL import Image
imgs = [Image.open(p).resize((540, 675), Image.Resampling.LANCZOS) for p in sys.argv[2:]]
strip = Image.new("RGB", (540 * len(imgs), 675))
for idx, im in enumerate(imgs):
    strip.paste(im, (idx * 540, 0))
strip.save(sys.argv[1], "PNG", optimize=True)
`,
  stripPath,
  ...slidePngs,
]);
console.log(`  🎞 Tira panorámica de continuidad generada -> ${path.basename(stripPath)}`);

// 3. MENÚ MULTI-CATEGORÍA EN 2 COLUMNAS (4 CATEGORÍAS, 12 ÍTEMS) + BCV 1-CLIC
console.log("\n--- 3. Menú Multi-Categoría 2 Columnas (4 categorías, 12 ítems) ---");
const multiMenuRaw = buildMultiCategoryMenu({
  brand,
  format: "flyer_a5",
  menuTitle: "Carta Nocturna",
  subtitle: "Cocina Nikkei, brasa marina y coctelería de autor",
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  categories: [
    {
      title: "Entradas & Crudos",
      items: [
        { name: "Tiradito de Pargo", description: "Ají margariteño, lima y cilantro fresco", priceUsd: 15 },
        { name: "Tataki de Atún Rojo", description: "Costra de sésamo negro y ponzu cítrico", priceUsd: 14.5 },
        { name: "Gyozas de Cerdo", description: "6 piezas a la plancha con aceite de chile", priceUsd: 11 },
      ],
    },
    {
      title: "Rolls Especiales",
      items: [
        { name: "Pampatar Acevichado", description: "Pesca del día, aguacate y leche de tigre", priceUsd: 16 },
        { name: "Fuego & Sal Roll", description: "Salmón flameado, queso crema y miel picante", priceUsd: 17 },
        { name: "Ebi Crunch", description: "Langostino tempura, palta y salsa tare", priceUsd: 15.5 },
      ],
    },
    {
      title: "Coctelería de Autor",
      items: [
        { name: "Yuzu Spritz", description: "Sake seco, yuzu japonés y espumante", priceUsd: 12 },
        { name: "Negroni Ahumado", description: "Gin botánico, vermut rojo y madera de cedro", priceUsd: 13 },
        { name: "Margarita de Parchita", description: "Tequila reposado, maracuyá y sal de ají", priceUsd: 11.5 },
      ],
    },
    {
      title: "Postres",
      items: [
        { name: "Cheesecake de Matcha", description: "Base de galleta tostada y cremoso japonés", priceUsd: 8.5 },
        { name: "Volcán de Cacao 70%", description: "Cacao venezolano tibio con helado de vainilla", priceUsd: 9 },
        { name: "Mochi Artesanal", description: "Trío de mango, fresa y té verde", priceUsd: 7.5 },
      ],
    },
  ],
});

const multiMenuRepaired = autoRepairScene(multiMenuRaw, 2);
exportSceneAssets({ scene: multiMenuRepaired.scene, outDir: OUT_DIR, fileBaseName: "menu-multicat-54-85" });
qaAll.push({
  name: "menu-multicat-54-85",
  score: multiMenuRepaired.report.score,
  passed: multiMenuRepaired.report.passed,
  col: multiMenuRepaired.report.metrics.collisionCount,
  safe: multiMenuRepaired.report.metrics.safeZoneViolations,
});
console.log(
  `  ${multiMenuRepaired.report.score === 100 ? "✅" : "⚠"} menu-multicat-54-85 (12 ítems) QA=${multiMenuRepaired.report.score}/100 (col=${multiMenuRepaired.report.metrics.collisionCount}, safe=${multiMenuRepaired.report.metrics.safeZoneViolations})`
);

// Verificar re-render BCV en 1 clic sobre los 12 ítems del menú multi-categoría
const multiBcv = updateSceneBcvRate({
  scene: multiMenuRepaired.scene,
  newBcvRate: 61.2,
  newBcvDate: "23/12/2026",
});
const multiBcvQa = auditSceneQA(multiBcv.scene);
exportSceneAssets({ scene: multiBcv.scene, outDir: OUT_DIR, fileBaseName: "menu-multicat-bcv-61-20" });
qaAll.push({
  name: "menu-multicat-bcv-61-20",
  score: multiBcvQa.score,
  passed: multiBcvQa.passed,
  col: multiBcvQa.metrics.collisionCount,
  safe: multiBcvQa.metrics.safeZoneViolations,
});
console.log(
  `  ${multiBcvQa.score === 100 ? "✅" : "⚠"} menu-multicat-bcv-61-20 actualizado en ${multiBcv.elapsedMs}ms (${multiBcv.updatedNodes.length} nodos) QA=${multiBcvQa.score}/100`
);

console.log("\n=== Resumen Final QA v1.1 ===");
const all100 = qaAll.every((s) => s.score === 100 && s.passed && s.col === 0 && s.safe === 0);
console.log(`Total piezas renderizadas: ${qaAll.length}`);
console.log(all100 ? "🎉 TODAS LAS PIEZAS v1.1 EN 100/100 QA." : "⚠ HAY PIEZAS POR REFINAR.");
