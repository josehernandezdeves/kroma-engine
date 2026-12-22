/**
 * Kroma Prisma Engine (v1.7) — Demo End-to-End del Backend Híbrido Playwright/Chromium:
 *  1. Gold Foil Stamping Luxury Gala Poster (oro metálico especular real)
 *  2. Editorial Glassmorphism Poster (backdrop-filter: blur(26px) real sobre fotografía)
 *  3. Letterpress Cotton Paper Menu (relieve hundido real + foil cobre metálico)
 * Exporta PNG 2x (2160×2700) y PDF vectorial con fuentes embebidas desde Chromium en RAM.
 */

import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { ChromiumRenderPool } from "./compiler/chromiumRenderer.ts";
import {
  buildEditorialGlassmorphismPoster,
  buildGoldFoilLuxuryPoster,
  buildLetterpressCottonMenu,
} from "./layout/chromiumFinishArchetypes.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v17-chromium-finishes");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.7 — Chromium/Playwright + Foil + Glassmorphism + Letterpress ===\n");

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

const pool = new ChromiumRenderPool();
await pool.init();

try {
  // 1. Gold Foil Stamping Luxury Gala Poster
  const foilRaw = buildGoldFoilLuxuryPoster({
    brand,
    kicker: "CENA MARIDAJE · EDICIÓN LIMITADA",
    headline: "Gala de Fin de Año",
    subtitle: "Menú degustación de 5 tiempos, cava reserva y barra de coctelería botánica frente al mar.",
    dateLine: "31 DE DICIEMBRE · 8:00 PM · PAMPATAR",
    priceUsd: 65,
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
  });
  const foilRep = autoRepairScene(foilRaw, 2);
  const r1 = await pool.renderScene({
    scene: foilRep.scene,
    outPngPath: path.join(OUT_DIR, "01-gold-foil-gala.png"),
    outPdfPath: path.join(OUT_DIR, "01-gold-foil-gala.pdf"),
    deviceScaleFactor: 2,
  });
  console.log(
    `  ✅ 01-gold-foil-gala | QA=${foilRep.report.score}/100 (col=${foilRep.report.metrics.collisionCount}, safe=${foilRep.report.metrics.safeZoneViolations}) | Chromium PNG 2x + PDF en ${r1.elapsedMs}ms`
  );

  // 2. Editorial Glassmorphism Poster (backdrop-filter real)
  const glassRaw = buildEditorialGlassmorphismPoster({
    brand,
    kicker: "SUNSET SESSION · TERRAZA",
    headline: "Coctelería de Autor",
    subheadline: "Humo de cedro, cítricos de la isla y música en vinilo frente a la bahía.",
    priceUsd: 14,
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
    rawPhotoPath: path.resolve("assets/stock/cocktail.jpg"),
    workDir: path.join(OUT_DIR, "glass-work"),
  });
  const glassRep = autoRepairScene(glassRaw, 2);
  const r2 = await pool.renderScene({
    scene: glassRep.scene,
    outPngPath: path.join(OUT_DIR, "02-editorial-glassmorphism.png"),
    outPdfPath: path.join(OUT_DIR, "02-editorial-glassmorphism.pdf"),
    deviceScaleFactor: 2,
  });
  console.log(
    `  ✅ 02-editorial-glassmorphism | QA=${glassRep.report.score}/100 (col=${glassRep.report.metrics.collisionCount}, safe=${glassRep.report.metrics.safeZoneViolations}) | Chromium PNG 2x + PDF en ${r2.elapsedMs}ms`
  );

  // 3. Letterpress Cotton Paper Menu + Copper Foil
  const lpRaw = buildLetterpressCottonMenu({
    brand,
    title: "Carta de Barra",
    subtitle: "Selección artesanal de autor — Pampatar",
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
    items: [
      { name: "Yuzu Spritz Ahumado", description: "Sake seco artesanal, yuzu japonés y romero flameado", priceUsd: 12 },
      { name: "Negroni de Cedro", description: "Gin botánico, vermut rojo y madera ahumada", priceUsd: 13 },
      { name: "Roll Pampatar Acevichado", description: "Pesca blanca del día, aguacate y leche de tigre", priceUsd: 16 },
      { name: "Tataki de Atún Rojo", description: "Costra de sésamo negro y ponzu cítrico", priceUsd: 14.5 },
      { name: "Volcán de Cacao 70%", description: "Cacao venezolano tibio con helado de vainilla", priceUsd: 9 },
    ],
  });
  const lpRep = autoRepairScene(lpRaw, 2);
  const r3 = await pool.renderScene({
    scene: lpRep.scene,
    outPngPath: path.join(OUT_DIR, "03-letterpress-cotton-menu.png"),
    outPdfPath: path.join(OUT_DIR, "03-letterpress-cotton-menu.pdf"),
    deviceScaleFactor: 2,
  });
  console.log(
    `  ✅ 03-letterpress-cotton-menu | QA=${lpRep.report.score}/100 (col=${lpRep.report.metrics.collisionCount}, safe=${lpRep.report.metrics.safeZoneViolations}) | Chromium PNG 2x + PDF en ${r3.elapsedMs}ms`
  );
} finally {
  await pool.close();
}

console.log("\n🎉 RENDER HÍBRIDO CHROMIUM v1.7 COMPLETADO.");
