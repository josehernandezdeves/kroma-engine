/**
 * Kroma Prisma Engine (v2.1) — Demo del Simulador de Atención Visual (Saliency Heatmap + Scanpath ①->②->③->④)
 * Evalúa 3 piezas reales de distintos rubros y genera la hoja visual de heatmaps y recorridos oculares.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { exportSceneAssets } from "./compiler/exporter.ts";
import type { BrandDNA } from "./contracts/brand.ts";
import { buildTextBehindSubjectPoster } from "./layout/cutoutArchetypes.ts";
import { buildRealEstatePropertyCard } from "./layout/industryPacks.ts";
import {
  analyzeAttentionScanpath,
  evaluateAestheticsMultimodal,
} from "./qa/attentionScanpath.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v21-attention-scanpath");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v2.1 — Saliency Heatmaps & Visual Scanpath Simulator ===\n");

const audioBrand: BrandDNA = {
  brandId: "kroma-audio-lab",
  version: "1.0",
  name: "Kroma Audio Lab",
  tagline: "Audio Wireless",
  industry: "tecnologia",
  tone: "energico",
  palette: { primary: "#38bdf8", secondary: "#f0be3d", accent: "#38bdf8", neutralLight: "#faf9f5", neutralDark: "#101418", ramps: {} },
  typography: { displayFamily: "Nimbus Sans", bodyFamily: "Noto Serif Display", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@kromaaudiolab.ve", city: "Porlamar, Margarita" },
};

const realEstateBrand: BrandDNA = {
  brandId: "costa-azul-inmobiliaria",
  version: "1.0",
  name: "Costa Azul Realty",
  tagline: "Propiedades Exclusivas",
  industry: "servicios",
  tone: "premium",
  palette: { primary: "#1c3d5a", secondary: "#c89b54", accent: "#1c3d5a", neutralLight: "#f8f7f4", neutralDark: "#14171a", ramps: {} },
  typography: { displayFamily: "Noto Serif Display", bodyFamily: "Noto Sans", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@costaazul.realty", whatsapp: "+58 412-555-7740", city: "Pampatar, Margarita" },
};

// 1. Analizar Flyer de Audífonos Re-Iluminado (Azul Hielo)
const s1 = autoRepairScene(
  buildTextBehindSubjectPoster({
    brand: audioBrand,
    kicker: "STUDIO LIGHT · ICE BLUE",
    giantWordTop: "PURE",
    giantWordBottom: "SOUND",
    subheadline: "Cancelación activa de ruido y 40 horas de autonomía.",
    priceUsd: 129,
    bcvRate: 61.2,
    bcvDate: "23/12/2026",
    rawPhotoPath: path.resolve("assets/stock/headphones.jpg"),
    subjectRotationDeg: -5,
    studioPolarity: "dark",
    studioLighting: { lightHex: "#38bdf8", direction: "top_right", intensity: 0.85 },
    workDir: path.join(OUT_DIR, "w1"),
  }).scene,
  2
).scene;
const exp1 = exportSceneAssets({ scene: s1, outDir: OUT_DIR, fileBaseName: "01-audio-base" });
const sp1 = analyzeAttentionScanpath({
  pngPath: exp1.pngPath!,
  scene: s1,
  outHeatmapPngPath: path.join(OUT_DIR, "01-audio-heatmap-scanpath.png"),
});
const ev1 = await evaluateAestheticsMultimodal({ pngPath: exp1.pngPath!, scene: s1, scanpath: sp1 });
console.log(
  `  ✅ Audífonos | attentionScore=${sp1.attentionScore}/100 | aesthetic=${ev1.aestheticScore}/100 | recorrido=${sp1.fixations.map((f) => `${f.order}:${f.matchedRole ?? "bg"}`).join(" -> ")}`
);

// 2. Analizar Ficha de Inmobiliaria con QR
const s2 = autoRepairScene(
  buildRealEstatePropertyCard({
    brand: realEstateBrand,
    operationTag: "EN VENTA",
    propertyTitle: "Villa Contemporánea Vista al Mar",
    locationLine: "Urb. Playa El Ángel · Pampatar, Margarita",
    specs: { areaM2: "280 m²", beds: "4", baths: "4.5", parking: "3" },
    priceUsd: 245000,
    qrWhatsappUrl: "https://wa.me/584125557740",
    rawPhotoPath: path.resolve("assets/stock/architecture.jpg"),
    workDir: path.join(OUT_DIR, "w2"),
  }),
  2
).scene;
const exp2 = exportSceneAssets({ scene: s2, outDir: OUT_DIR, fileBaseName: "02-realty-base" });
const sp2 = analyzeAttentionScanpath({
  pngPath: exp2.pngPath!,
  scene: s2,
  outHeatmapPngPath: path.join(OUT_DIR, "02-realty-heatmap-scanpath.png"),
});
const ev2 = await evaluateAestheticsMultimodal({ pngPath: exp2.pngPath!, scene: s2, scanpath: sp2 });
console.log(
  `  ✅ Inmobiliaria | attentionScore=${sp2.attentionScore}/100 | aesthetic=${ev2.aestheticScore}/100 | recorrido=${sp2.fixations.map((f) => `${f.order}:${f.matchedRole ?? "bg"}`).join(" -> ")}`
);

// Generar comparativa lado a lado de ambos heatmaps + scanpaths
const stripPath = path.join(OUT_DIR, "00-SCANPATH-HEATMAPS-v21.png");
execFileSync("python3", [
  "-c",
  `
import sys
from PIL import Image
im1 = Image.open(sys.argv[2]).convert("RGB").resize((540, 675), Image.Resampling.LANCZOS)
im2 = Image.open(sys.argv[3]).convert("RGB").resize((540, 675), Image.Resampling.LANCZOS)
pad = 24
out = Image.new("RGB", (540*2 + pad*3, 675 + pad*2), (18, 18, 20))
out.paste(im1, (pad, pad))
out.paste(im2, (pad*2 + 540, pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
  stripPath,
  sp1.heatmapOverlayPngPath,
  sp2.heatmapOverlayPngPath,
]);
console.log(`\n🔥 Heatmaps + Scanpaths generados -> ${path.basename(stripPath)}`);
