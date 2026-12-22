/**
 * Kroma Prisma Engine (v1.9) — Demo End-to-End:
 * 1. Motor de Re-Iluminación de Estudio & Color de Luz sobre el flyer de los audífonos:
 *    - Luz Carmesí Cálida desde arriba-izquierda (estudio oscuro dramático)
 *    - Luz Azul Hielo desde arriba-derecha (estudio oscuro dramático)
 *    - Luz Ámbar Dorada desde arriba (estudio claro cálido)
 *    + Comparativa lado a lado de las 3 iluminaciones!
 * 2. Ingestión Data-to-Design: lista sucia real de WhatsApp -> normalización española + Anchor Pricing -> Menú 100/100 QA.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { exportSceneAssets } from "./compiler/exporter.ts";
import type { BrandDNA } from "./contracts/brand.ts";
import { ingestDirtyPriceList } from "./data/priceListIngestor.ts";
import { buildTextBehindSubjectPoster } from "./layout/cutoutArchetypes.ts";
import { buildMultiCategoryMenu } from "./layout/multiCategoryMenu.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v19-relighting-data");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.9 — Re-Iluminación de Estudio + Data-to-Design ===\n");

const audioBrand: BrandDNA = {
  brandId: "kroma-audio-lab",
  version: "1.0",
  name: "Kroma Audio Lab",
  tagline: "Acústica de Estudio & Audio Wireless",
  industry: "tecnologia",
  tone: "energico",
  palette: {
    primary: "#e03e36",
    secondary: "#f0be3d",
    accent: "#e03e36",
    neutralLight: "#faf9f5",
    neutralDark: "#121010",
    ramps: {},
  },
  typography: { displayFamily: "Nimbus Sans", bodyFamily: "Noto Serif Display", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@kromaaudiolab.ve", whatsapp: "+58 414-555-0192", city: "Porlamar, Margarita" },
};

const headphonesPhoto = path.resolve("assets/stock/headphones.jpg");

// 1A. Luz Carmesí desde arriba-izquierda (Estudio Oscuro)
console.log("--- 1. Re-Iluminación Direccional en Flyer de Audífonos (3 ambientes de luz) ---");
const lit1 = buildTextBehindSubjectPoster({
  brand: audioBrand,
  kicker: "STUDIO LIGHT · CRIMSON LEFT",
  giantWordTop: "PURE",
  giantWordBottom: "SOUND",
  subheadline: "Cancelación activa de ruido y 40 horas de autonomía inalámbrica.",
  priceUsd: 129,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  rawPhotoPath: headphonesPhoto,
  subjectRotationDeg: -5,
  studioPolarity: "dark",
  studioLighting: { lightHex: "#ff3d2e", direction: "top_left", intensity: 0.85 },
  workDir: path.join(OUT_DIR, "work-crimson"),
});
const rep1 = autoRepairScene(lit1.scene, 2);
const exp1 = exportSceneAssets({ scene: rep1.scene, outDir: OUT_DIR, fileBaseName: "01-audio-light-crimson-left" });
console.log(`  ✅ 01-audio-light-crimson-left | QA=${rep1.report.score}/100 (col=${rep1.report.metrics.collisionCount}, safe=${rep1.report.metrics.safeZoneViolations})`);

// 1B. Luz Azul Hielo desde arriba-derecha (Estudio Oscuro)
const lit2 = buildTextBehindSubjectPoster({
  brand: audioBrand,
  kicker: "STUDIO LIGHT · ICE BLUE RIGHT",
  giantWordTop: "PURE",
  giantWordBottom: "SOUND",
  subheadline: "Cancelación activa de ruido y 40 horas de autonomía inalámbrica.",
  priceUsd: 129,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  rawPhotoPath: headphonesPhoto,
  subjectRotationDeg: -5,
  studioPolarity: "dark",
  studioLighting: { lightHex: "#38bdf8", direction: "top_right", intensity: 0.85 },
  workDir: path.join(OUT_DIR, "work-iceblue"),
});
const rep2 = autoRepairScene(lit2.scene, 2);
const exp2 = exportSceneAssets({ scene: rep2.scene, outDir: OUT_DIR, fileBaseName: "02-audio-light-iceblue-right" });
console.log(`  ✅ 02-audio-light-iceblue-right | QA=${rep2.report.score}/100 (col=${rep2.report.metrics.collisionCount}, safe=${rep2.report.metrics.safeZoneViolations})`);

// 1C. Luz Ámbar Dorada cenital (Estudio Oscuro Cálido)
const lit3 = buildTextBehindSubjectPoster({
  brand: audioBrand,
  kicker: "STUDIO LIGHT · GOLDEN RIM TOP",
  giantWordTop: "PURE",
  giantWordBottom: "SOUND",
  subheadline: "Cancelación activa de ruido y 40 horas de autonomía inalámbrica.",
  priceUsd: 129,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  rawPhotoPath: headphonesPhoto,
  subjectRotationDeg: -5,
  studioPolarity: "dark",
  studioLighting: { lightHex: "#f5a623", direction: "rim_top", intensity: 0.85 },
  workDir: path.join(OUT_DIR, "work-golden"),
});
const rep3 = autoRepairScene(lit3.scene, 2);
const exp3 = exportSceneAssets({ scene: rep3.scene, outDir: OUT_DIR, fileBaseName: "03-audio-light-golden-top" });
console.log(`  ✅ 03-audio-light-golden-top | QA=${rep3.report.score}/100 (col=${rep3.report.metrics.collisionCount}, safe=${rep3.report.metrics.safeZoneViolations})`);

// Tira comparativa de las 3 iluminaciones de estudio
const stripPath = path.join(OUT_DIR, "00-COMPARATIVA-3-iluminaciones-audifonos.png");
execFileSync("python3", [
  "-c",
  `
import sys
from PIL import Image
imgs = [Image.open(p).convert("RGB").resize((540, 675), Image.Resampling.LANCZOS) for p in sys.argv[2:]]
pad = 22
out = Image.new("RGB", (len(imgs)*540 + (len(imgs)+1)*pad, 675 + pad*2), (16, 16, 18))
for i, im in enumerate(imgs):
    out.paste(im, (pad + i*(540+pad), pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
  stripPath,
  exp1.pngPath!,
  exp2.pngPath!,
  exp3.pngPath!,
]);
console.log(`  💡 Comparativa 3 iluminaciones -> ${path.basename(stripPath)}`);

// 2. DATA-TO-DESIGN: Lista sucia real de WhatsApp -> Menú editorial 100/100 QA
console.log("\n--- 2. Data-to-Design: Lista Sucia de WhatsApp -> Menú Multi-Categoría ---");
const dirtyWhatsappList = `
🍔 HAMBURGUESAS
- hamburguesa clasica 8$ carne 150gr queso cheddar y salsa de la casa
- doble smash trufada 12.5$ *mas pedida* doble carne 200gr tocineta ahumada y pan brioche
- crispy chicken 9.5$ pechuga crujiente pepinillos y mayonesa de aji

🍟 ENTRADAS Y EXTRAS
* tequenos artesanales 6$ 6 unidades con salsa tartara
* papas trufadas 5$ con parmesano y perejil fresco
* aros de cebolla 4.5$ empanizados en cerveza artesanal

🥤 BEBIDAS Y COCTELES
- limonada de hierbabuena 3.5$ 500ml bien fria
- coctel de maracuya 7$ ron añejo limon y parchita
- cafe espresso doble 3$ origen andino recien molido

🍫 POSTRES
- volcan de chocolate 6.5$ tibio con helado de vainilla
- cheesecake de limon 6$ base de galleta tostada
`;

const ingested = ingestDirtyPriceList(dirtyWhatsappList);
console.log(
  `  Ingestados ${ingested.totalItems} ítems en ${ingested.categories.length} categorías | normalizaciones españolas=${ingested.normalizationsApplied} | estrella="${ingested.featuredItemName}"`
);

const burgerBrand: BrandDNA = {
  brandId: "brasa-urbana",
  version: "1.0",
  name: "Brasa Urbana",
  tagline: "Smash Burgers & Coctelería",
  industry: "gastronomia",
  tone: "juvenil",
  palette: {
    primary: "#b84125",
    secondary: "#f0be3d",
    accent: "#b84125",
    neutralLight: "#faf7f2",
    neutralDark: "#151412",
    ramps: {},
  },
  typography: { displayFamily: "Noto Serif Display", bodyFamily: "Noto Sans", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@brasaurbana.ve", whatsapp: "+58 412-555-6610", city: "Porlamar, Margarita" },
};

const menuRaw = buildMultiCategoryMenu({
  brand: burgerBrand,
  format: "flyer_a5",
  menuTitle: "Menú Brasa Urbana",
  subtitle: "Generado automáticamente desde lista de WhatsApp · Precios a tasa BCV",
  categories: ingested.categories,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
});
const menuRep = autoRepairScene(menuRaw, 2);
exportSceneAssets({ scene: menuRep.scene, outDir: OUT_DIR, fileBaseName: "04-whatsapp-dirty-to-menu" });
console.log(
  `  ✅ 04-whatsapp-dirty-to-menu | QA=${menuRep.report.score}/100 (col=${menuRep.report.metrics.collisionCount}, safe=${menuRep.report.metrics.safeZoneViolations})`
);
