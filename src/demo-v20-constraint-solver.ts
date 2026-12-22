/**
 * Kroma Prisma Engine (v2.0) — Constraint Auto-Layout Solver Live Reflow Stress-Test
 * Demuestra UNA SOLA definición declarativa (sin coordenadas x,y) adaptándose en < 2ms a:
 *  1. Caso Base (4:5, titular corto de 1 línea + precio dual BCV)
 *  2. Mutación Extrema (4:5, titular largo de 3 líneas + badge promocional extra + descripción larga -> la foto se comprime automáticamente con 0 colisiones!)
 *  3. Cambio de Formato sin Precio (9:16 Story, bloque de precio oculto -> el solver redistribuye el espacio con proporción editorial!)
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "./color/colorEngine.ts";
import { exportSceneAssets } from "./compiler/exporter.ts";
import type { BrandDNA } from "./contracts/brand.ts";
import type { CanvasFormatId } from "./contracts/scene.ts";
import {
  solveConstraintTreeToScene,
  type ConstraintStackNode,
} from "./layout/constraintSolver.ts";
import { buildBcvStamp, formatDualPrice } from "./pricing/bcvPricing.ts";
import { auditSceneQA } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v20-constraint-solver");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v2.0 — Constraint Auto-Layout Solver & Live Reflow ===\n");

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

/** UNA SOLA definición declarativa basada en restricciones (0 coordenadas x, y) */
function buildAutoLayoutEditorialPoster(params: {
  brand: BrandDNA;
  format: CanvasFormatId;
  kicker: string;
  headline: string;
  extraPromoBadge?: string;
  body: string;
  photoPath: string;
  priceUsd?: number;
  bcvRate: number;
  bcvDate: string;
}) {
  const primLch = hexToOklch(params.brand.palette.primary);
  const bg = "#f7f4ee";
  const ink = "#151311";
  const muted = "#5e574e";
  const accent = ensureReadableForeground(params.brand.palette.primary, bg, 58).color;
  const badgeBg = oklchToHex({ l: Math.min(0.4, primLch.l), c: Math.min(0.15, primLch.c), h: primLch.h });
  const badgeFg = ensureReadableForeground("#faf9f5", badgeBg, 78).color;
  const dual =
    params.priceUsd !== undefined
      ? formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec")
      : null;

  const root: ConstraintStackNode = {
    id: "root_vstack",
    kind: "vstack",
    gap: 24,
    children: [
      // 1. Header HStack
      {
        id: "hdr_row",
        kind: "hstack",
        gap: 16,
        alignItems: "center",
        children: [
          {
            id: "hdr_brand",
            kind: "text",
            role: "kicker",
            flexGrow: 1,
            text: params.brand.name.toUpperCase(),
            style: {
              fontFamily: "Noto Serif Display",
              fontSize: 26,
              minFontSize: 18,
              maxFontSize: 30,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacingEm: 0.14,
              color: ink,
              align: "left",
              maxLines: 1,
            },
          },
          {
            id: "hdr_kicker",
            kind: "text",
            role: "badge",
            widthFraction: 0.44,
            text: params.kicker.toUpperCase(),
            style: {
              fontFamily: "Noto Sans",
              fontSize: 15,
              minFontSize: 12,
              maxFontSize: 18,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacingEm: 0.16,
              color: accent,
              align: "right",
              maxLines: 1,
            },
          },
        ],
      },
      // 2. Foto Hero elástica (crece o se comprime automáticamente según el espacio libre!)
      {
        id: "hero_photo",
        kind: "image",
        role: "product_photo",
        src: params.photoPath,
        fit: "cover",
        radius: 12,
        flexGrow: 1,
        minHeight: 280,
      },
      // 3. Badge promocional opcional (aparece/desaparece y refluye todo automáticamente!)
      {
        id: "promo_badge_box",
        kind: "hstack",
        hidden: !params.extraPromoBadge,
        padding: { top: 10, bottom: 10, left: 18, right: 18 },
        surface: { fill: badgeBg, radius: 6 },
        children: [
          {
            id: "promo_badge_txt",
            kind: "text",
            role: "badge",
            effectiveBgColor: badgeBg,
            text: (params.extraPromoBadge ?? "").toUpperCase(),
            style: {
              fontFamily: "Noto Sans",
              fontSize: 16,
              minFontSize: 13,
              maxFontSize: 18,
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacingEm: 0.14,
              color: badgeFg,
              align: "center",
              maxLines: 1,
            },
          },
        ],
      },
      // 4. Titular editorial (auto-mide 1, 2 o 3 líneas y empuja los bloques inferiores)
      {
        id: "main_headline",
        kind: "text",
        role: "headline",
        priority: 5,
        text: params.headline,
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 64,
          minFontSize: 40,
          maxFontSize: 72,
          fontWeight: 700,
          fontStyle: "italic",
          lineHeight: 1.06,
          letterSpacingEm: -0.02,
          color: ink,
          align: "left",
          maxLines: 3,
        },
      },
      // 5. Banda inferior: Cuerpo izquierda + Tarjeta de Precio derecha (opcional!)
      {
        id: "body_price_row",
        kind: "hstack",
        gap: 28,
        alignItems: "center",
        children: [
          {
            id: "main_body",
            kind: "text",
            role: "subheadline",
            flexGrow: 1,
            text: params.body,
            style: {
              fontFamily: "Noto Sans",
              fontSize: 23,
              minFontSize: 17,
              maxFontSize: 25,
              fontWeight: 400,
              lineHeight: 1.4,
              letterSpacingEm: 0,
              color: muted,
              align: "left",
              maxLines: 4,
            },
          },
          {
            id: "price_card",
            kind: "vstack",
            hidden: !dual,
            width: 260,
            gap: 6,
            padding: { top: 18, bottom: 18, left: 20, right: 20 },
            surface: { fill: badgeBg, radius: 10 },
            children: [
              {
                id: "price_usd",
                kind: "text",
                role: "price_primary",
                priority: 5,
                effectiveBgColor: badgeBg,
                text: dual?.usdText ?? "",
                style: {
                  fontFamily: "Noto Serif Display",
                  fontSize: 54,
                  minFontSize: 36,
                  maxFontSize: 60,
                  fontWeight: 800,
                  lineHeight: 1.0,
                  letterSpacingEm: -0.02,
                  color: badgeFg,
                  align: "center",
                  maxLines: 1,
                },
              },
              {
                id: "price_bs",
                kind: "text",
                role: "price_secondary",
                priority: 4,
                effectiveBgColor: badgeBg,
                text: dual?.bsText ?? "",
                style: {
                  fontFamily: "Noto Sans",
                  fontSize: 18,
                  minFontSize: 14,
                  maxFontSize: 20,
                  fontWeight: 700,
                  lineHeight: 1.1,
                  letterSpacingEm: 0.03,
                  color: badgeFg,
                  align: "center",
                  maxLines: 1,
                },
              },
            ],
          },
        ],
      },
      // 6. Regla + Pie de página
      { id: "foot_rule", kind: "rule", color: muted, thickness: 1, opacity: 0.3 },
      {
        id: "foot_row",
        kind: "hstack",
        gap: 16,
        children: [
          {
            id: "foot_contact",
            kind: "text",
            role: "footer",
            flexGrow: 1,
            text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
            style: {
              fontFamily: "Noto Sans",
              fontSize: 16,
              minFontSize: 13,
              maxFontSize: 18,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacingEm: 0.02,
              color: ink,
              align: "left",
              maxLines: 1,
            },
          },
          {
            id: "foot_bcv",
            kind: "text",
            role: "bcv_stamp",
            widthFraction: 0.48,
            text: buildBcvStamp(params.bcvRate, params.bcvDate),
            style: {
              fontFamily: "Noto Sans",
              fontSize: 15,
              minFontSize: 12,
              maxFontSize: 17,
              fontWeight: 500,
              lineHeight: 1.1,
              letterSpacingEm: 0.02,
              color: muted,
              align: "right",
              maxLines: 1,
            },
          },
        ],
      },
    ],
  };

  return solveConstraintTreeToScene({
    sceneId: `kroma_v20_${params.format}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "constraint_autolayout_editorial",
    format: params.format,
    polarity: "light",
    backgroundColor: bg,
    paperGrain: 0.04,
    bcvRate: params.bcvRate,
    bcvDate: params.bcvDate,
    root,
  });
}

const sushiPhoto = path.resolve("assets/stock/sushi.jpg");

// PRUEBA A: Base (1 línea de titular + precio)
const caseA = buildAutoLayoutEditorialPoster({
  brand,
  format: "ig_post_portrait",
  kicker: "VIERNES DE SUSHI",
  headline: "2×1 en Rolls",
  body: "Pesca fresca del día, barra en vivo y coctelería de autor en Pampatar.",
  photoPath: sushiPhoto,
  priceUsd: 16,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
});
const qaA = auditSceneQA(caseA.scene);
const expA = exportSceneAssets({ scene: caseA.scene, outDir: OUT_DIR, fileBaseName: "01-reflow-base" });
console.log(
  `  ${qaA.score === 100 ? "✅" : "⚠"} Caso A (Base) resuelto en ${caseA.elapsedMs}ms | QA=${qaA.score}/100 (col=${qaA.metrics.collisionCount}, safe=${qaA.metrics.safeZoneViolations})`
);

// PRUEBA B: Mutación Extrema (titular de 3 líneas + badge extra + texto largo -> reflow automático!)
const caseB = buildAutoLayoutEditorialPoster({
  brand,
  format: "ig_post_portrait",
  kicker: "FESTIVAL GASTRONÓMICO",
  headline: "Festival Nocturno de Sushi Nikkei & Coctelería de Autor",
  extraPromoBadge: "INCLUYE DELIVERY GRATIS EN PAMPATAR Y PORLAMAR",
  body: "Disfruta nuestra barra libre de rolls especiales, tiraditos de pesca local y cócteles ahumados todos los viernes y sábados desde las 6pm.",
  photoPath: sushiPhoto,
  priceUsd: 16,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
});
const qaB = auditSceneQA(caseB.scene);
const expB = exportSceneAssets({ scene: caseB.scene, outDir: OUT_DIR, fileBaseName: "02-reflow-long-copy-badge" });
console.log(
  `  ${qaB.score === 100 ? "✅" : "⚠"} Caso B (Texto Largo + Badge Extra) resuelto en ${caseB.elapsedMs}ms | QA=${qaB.score}/100 (col=${qaB.metrics.collisionCount}, safe=${qaB.metrics.safeZoneViolations})`
);

// PRUEBA C: Cambio de Formato a Story 9:16 + Precio Oculto (el solver expande foto y texto automáticamente!)
const caseC = buildAutoLayoutEditorialPoster({
  brand,
  format: "ig_story",
  kicker: "RESERVA HOY",
  headline: "Noche de Barra & Mar",
  body: "Viernes y sábados de 6pm a 12am en Pampatar. Escríbenos por WhatsApp para reservar mesa en terraza.",
  photoPath: sushiPhoto,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
});
const qaC = auditSceneQA(caseC.scene);
const expC = exportSceneAssets({ scene: caseC.scene, outDir: OUT_DIR, fileBaseName: "03-reflow-story-no-price" });
console.log(
  `  ${qaC.score === 100 ? "✅" : "⚠"} Caso C (Story 9:16 sin Precio) resuelto en ${caseC.elapsedMs}ms | QA=${qaC.score}/100 (col=${qaC.metrics.collisionCount}, safe=${qaC.metrics.safeZoneViolations})`
);

// Comparativa visual lado a lado de los 3 reflows
const compPath = path.join(OUT_DIR, "00-COMPARATIVA-v20-reflow.png");
execFileSync("python3", [
  "-c",
  `
import sys
from PIL import Image
imA = Image.open(sys.argv[2]).convert("RGB").resize((540, 675), Image.Resampling.LANCZOS)
imB = Image.open(sys.argv[3]).convert("RGB").resize((540, 675), Image.Resampling.LANCZOS)
imC = Image.open(sys.argv[4]).convert("RGB").resize((380, 675), Image.Resampling.LANCZOS)
pad = 24
out = Image.new("RGB", (540 + 540 + 380 + pad*4, 675 + pad*2), (24, 24, 26))
out.paste(imA, (pad, pad))
out.paste(imB, (pad*2 + 540, pad))
out.paste(imC, (pad*3 + 1080, pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
  compPath,
  expA.pngPath!,
  expB.pngPath!,
  expC.pngPath!,
]);
console.log(`\n🖼 Comparativa Reflow v2.0 -> ${path.basename(compPath)}`);
