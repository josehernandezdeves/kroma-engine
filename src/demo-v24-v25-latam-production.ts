/**
 * Kroma Prisma Engine (v2.4 + v2.5) — Demo Visual LatAm Multi-Idioma & Multi-Moneda
 * Genera la misma campaña estacional (San Valentín) en 3 mercados reales:
 *   1. Venezuela (ES · USD + Bs. BCV)
 *   2. Colombia / Turismo Internacional (EN · USD + COP)
 *   3. Brasil (PT · USD + BRL R$)
 * + Comparativa visual 3-en-1 + Prueba del Live JSON-Patch Protocol (Undo/Redo).
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { exportSceneAssets } from "./compiler/exporter.ts";
import { buildSeasonalLocalizedPoster } from "./i18n/seasonalCampaigns.ts";
import { KromaLiveEditorSession } from "./os/livePatchProtocol.ts";
import { auditSceneQA } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v24-v25-latam-prod");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v2.4 + v2.5 — LatAm Multi-Moneda/Idioma + Live Patch ===\n");

const { brand } = extractBrandDNA({
  brandId: "fuego-y-sal",
  name: "Fuego & Sal",
  tagline: "Oceanfront Nikkei & Cocktails",
  industry: "gastronomia",
  logoPath: path.resolve("out/v08-brand-dna/whatsapp-logo-fuego-y-sal.jpg"),
  contact: {
    instagram: "@fuegoysal.mgta",
    whatsapp: "+58 412-555-8821",
    city: "Pampatar, Margarita",
  },
  assetsOutDir: path.join(OUT_DIR, "brand-work"),
});

const winePhoto = path.resolve("assets/stock/wine.jpg");

// 1. Venezuela (ES · USD + Bs. BCV)
const sVe = buildSeasonalLocalizedPoster({
  brand,
  event: "valentines",
  locale: "es",
  photoPath: winePhoto,
  amountBase: 68,
  baseCurrency: "USD",
  localCurrency: "VES",
  exchangeRate: 61.2,
  rateDate: "23/12/2026",
});
const expVe = exportSceneAssets({ scene: sVe, outDir: OUT_DIR, fileBaseName: "01-latam-VE-ES-bcv" });
console.log(`  ✅ Venezuela (ES · USD/VES) | QA=${auditSceneQA(sVe).score}/100`);

// 2. Colombia / Turismo (EN · USD + COP)
const sEn = buildSeasonalLocalizedPoster({
  brand,
  event: "valentines",
  locale: "en",
  photoPath: winePhoto,
  amountBase: 68,
  baseCurrency: "USD",
  localCurrency: "COP",
  exchangeRate: 4120,
  rateDate: "23/12/2026",
});
const expEn = exportSceneAssets({ scene: sEn, outDir: OUT_DIR, fileBaseName: "02-latam-CO-EN-cop" });
console.log(`  ✅ Colombia/Turismo (EN · USD/COP) | QA=${auditSceneQA(sEn).score}/100`);

// 3. Brasil (PT · USD + BRL)
const sPt = buildSeasonalLocalizedPoster({
  brand,
  event: "valentines",
  locale: "pt",
  photoPath: winePhoto,
  amountBase: 68,
  baseCurrency: "USD",
  localCurrency: "BRL",
  exchangeRate: 5.85,
  rateDate: "23/12/2026",
});
const expPt = exportSceneAssets({ scene: sPt, outDir: OUT_DIR, fileBaseName: "03-latam-BR-PT-brl" });
console.log(`  ✅ Brasil (PT · USD/BRL) | QA=${auditSceneQA(sPt).score}/100`);

// 4. Live JSON-Patch Protocol benchmark
const session = new KromaLiveEditorSession(sVe);
const p1 = session.apply({ op: "set_text", nodeId: "seas_headline", text: "Cena de San Valentín 2026" });
const p2 = session.apply({ op: "update_bcv", rate: 64.5, date: "24/12/2026" });
const u1 = session.undo();
console.log(
  `\n⚡ Live Patch Protocol: set_text=${p1.elapsedMs}ms | update_bcv=${p2.elapsedMs}ms | undo=${u1.elapsedMs}ms | QA=${u1.qaReport.score}/100`
);

// Comparativa visual 3 países / 3 idiomas
const compPath = path.join(OUT_DIR, "00-LATAM-ES-EN-PT-v24.png");
execFileSync("python3", [
  "-c",
  `
import sys
from PIL import Image
imgs = [Image.open(p).convert("RGB").resize((540, 675), Image.Resampling.LANCZOS) for p in sys.argv[2:]]
pad = 22
out = Image.new("RGB", (len(imgs)*540 + (len(imgs)+1)*pad, 675 + pad*2), (20, 20, 22))
for i, im in enumerate(imgs):
    out.paste(im, (pad + i*(540+pad), pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
  compPath,
  expVe.pngPath!,
  expEn.pngPath!,
  expPt.pngPath!,
]);
console.log(`🖼 Comparativa LatAm ES/EN/PT -> ${path.basename(compPath)}`);
