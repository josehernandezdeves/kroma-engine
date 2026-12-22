/**
 * Kroma Render Core (KRC) — 10 New Studio Styles, Part A (Styles 09–13)
 *   09. midcentury_modern_poster   — Saul Bass / Charley Harper (flat cut-paper geometry)
 *   10. brutalist_concrete_typo    — Experimental Jetset / Wim Crouwel (raw concrete grid)
 *   11. botanical_apothecary_print — Aesop / Buly 1803 / Diptyque (oval crest + formula specs)
 *   12. kinetic_sport_stripes      — Lance Wyman Mexico '68 / Fortunato Depero (speed stripes)
 *   13. mediterranean_azulejo      — Positano / Lisbon Azulejo / Jacquemus (ceramic frieze)
 */

import type { BrandDNA } from "../contracts/brand.ts";
import type {
  CanvasFormatId,
  MenuItemData,
  SceneGraph,
  SceneNode,
} from "../contracts/scene.ts";
import { buildBcvStamp, formatDualPrice, formatMenuItemsBcv } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import {
  buildAzulejoFriezePath,
  buildFourPointStarPath,
} from "../vectors/vectorSynthesizer.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/* ============================================================================
 * 09. MID-CENTURY MODERN (Saul Bass / Charley Harper — Flat Cut-Paper Geometry)
 * ============================================================================ */
export function buildMidCenturyModernPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  headline: string;
  subheadline: string;
  details: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  // Paleta Mid-Century 1958: Crema, Oliva, Naranja quemado, Mostaza, Carbón (cero gradientes!)
  const cream = "#f4ecdc";
  const olive = "#4b5e3c";
  const burnt = "#cc4c24";
  const mustard = "#e3a622";
  const charcoal = "#1a1815";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const nodes: SceneNode[] = [];

  // Composición "Minimal Realism" estilo Charley Harper / Saul Bass:
  // Bloque oliva recortado + semicírculo mostaza + hoja/cuña naranja quemado
  nodes.push({
    id: "mcm_olive_block",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "path",
    fill: olive,
    rect: { x: safeZone.left, y: safeZone.top + 80, w: 460, h: 430 },
    pathData: `M ${safeZone.left} ${safeZone.top + 110} L ${safeZone.left + 440} ${safeZone.top + 80} L ${safeZone.left + 460} ${safeZone.top + 490} L ${safeZone.left + 16} ${safeZone.top + 510} Z`,
  });
  nodes.push({
    id: "mcm_sun_semi",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "circle",
    fill: mustard,
    rect: { x: safeZone.left + 350, y: safeZone.top + 130, w: 300, h: 300 },
  });
  nodes.push({
    id: "mcm_burnt_wedge",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "path",
    fill: burnt,
    rect: { x: safeZone.left + 540, y: safeZone.top + 190, w: 360, h: 320 },
    pathData: `M ${safeZone.left + 580} ${safeZone.top + 190} L ${safeZone.left + 900} ${safeZone.top + 250} L ${safeZone.left + 840} ${safeZone.top + 510} L ${safeZone.left + 540} ${safeZone.top + 460} Z`,
  });
  // Detalle Charley Harper: 3 hojas geométricas estilizadas en crema dentro del bloque oliva
  for (let i = 0; i < 3; i++) {
    const lx = safeZone.left + 90 + i * 95;
    const ly = safeZone.top + 220 + i * 65;
    nodes.push({
      id: `mcm_leaf_${i}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "path",
      fill: cream,
      rect: { x: lx, y: ly, w: 60, h: 60 },
      pathData: `M ${lx} ${ly + 30} Q ${lx + 30} ${ly - 10}, ${lx + 60} ${ly + 30} Q ${lx + 30} ${ly + 70}, ${lx} ${ly + 30} Z`,
    });
  }

  // Cabecera Mid-Century
  nodes.push(
    fitTextNode({
      id: "mcm_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.58, h: 30 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: charcoal,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mcm_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: cream,
      rect: { x: safeZone.left + innerW * 0.58, y: safeZone.top + 3, w: innerW * 0.42, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.12,
        color: olive,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular con ritmo Saul Bass (cortado asimétrico)
  const textY = safeZone.top + 558;
  nodes.push(
    fitTextNode({
      id: "mcm_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: textY, w: innerW, h: 196 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 88,
        minFontSize: 56,
        maxFontSize: 94,
        fontWeight: 700,
        lineHeight: 0.96,
        letterSpacingEm: -0.02,
        color: charcoal,
        align: "left",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mcm_subhead",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: textY + 210, w: innerW * 0.56, h: 88 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 24,
        fontWeight: 600,
        lineHeight: 1.35,
        letterSpacingEm: 0,
        color: "#36312a",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mcm_details",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.details,
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: textY + 314, w: innerW * 0.56, h: 48 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.35,
        letterSpacingEm: 0.02,
        color: olive,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Bloque de precio inclinado -3° estilo papel recortado Saul Bass (dentro de safeZone)
  const pW = 304;
  const pH = 148;
  const pX = width - safeZone.right - pW - 14;
  const pY = textY + 214;
  nodes.push({
    id: "mcm_price_paper",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    rotationDeg: -3,
    shape: "rect",
    fill: charcoal,
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "mcm_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      rotationDeg: -3,
      text: dual.usdText,
      effectiveBgColor: charcoal,
      rect: { x: pX + 20, y: pY + 24, w: pW - 40, h: 68 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: mustard,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "mcm_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      rotationDeg: -3,
      text: dual.bsText,
      effectiveBgColor: charcoal,
      rect: { x: pX + 20, y: pY + 100, w: pW - 40, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: cream,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer
  const footY = height - safeZone.bottom - 34;
  nodes.push(
    fitTextNode({
      id: "mcm_footer_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.54, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: charcoal,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "mcm_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: cream,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: olive,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `mcm_${params.brand.brandId}_${params.seed ?? 9}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "midcentury_modern_poster",
    format,
    polarity: "light",
    seed: params.seed ?? 9,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: cream, paperGrain: 0.036 },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.4.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 10. BRUTALIST CONCRETE TYPO (Experimental Jetset / Wim Crouwel)
 * ============================================================================ */
export function buildBrutalistConcretePoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  indexCode: string;
  stackedLines: [string, string, string];
  manifesto: string;
  priceUsd: number;
  priceUnit: string;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const concrete = "#e5e3dc";
  const black = "#0e0e0e";
  const acidLime = "#c8ff00";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Rejilla estructural brutalista expuesta (celdas con borde sólido 3px negro)
  const topY = safeZone.top;
  const totalH = height - safeZone.top - safeZone.bottom;
  nodes.push({
    id: "brut_outer",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: "none",
    stroke: black,
    strokeWidth: 3.5,
    rect: { x: safeZone.left, y: topY, w: innerW, h: totalH },
  });

  // Fila 1: Cabecera técnica (altura 74px)
  const row1H = 74;
  nodes.push({
    id: "brut_h1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "line",
    stroke: black,
    strokeWidth: 3,
    rect: { x: safeZone.left, y: topY + row1H, w: innerW, h: 3 },
  });
  nodes.push({
    id: "brut_v1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "line",
    stroke: black,
    strokeWidth: 3,
    rect: { x: safeZone.left + innerW * 0.65, y: topY, w: 0, h: row1H },
  });

  nodes.push(
    fitTextNode({
      id: "brut_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + 24, y: topY + 22, w: innerW * 0.65 - 48, h: 32 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 28,
        minFontSize: 20,
        maxFontSize: 30,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: 0.06,
        color: black,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "brut_code",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.indexCode.toUpperCase(),
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + innerW * 0.65 + 20, y: topY + 26, w: innerW * 0.35 - 40, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 12,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.08,
        color: black,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // 3 Bandas tipográficas monumentales apiladas (la 2da en Acid Lime invertido!)
  const bandH = 196;
  params.stackedLines.forEach((line, idx) => {
    const by = topY + row1H + idx * bandH;
    const isLime = idx === 1;
    const isBlack = idx === 2;
    const bg = isLime ? acidLime : isBlack ? black : concrete;
    const fg = isBlack ? concrete : black;

    if (isLime || isBlack) {
      nodes.push({
        id: `brut_band_bg_${idx}`,
        type: "shape",
        role: "badge",
        priority: 3,
        zIndex: 4,
        locked: true,
        shape: "rect",
        fill: bg,
        rect: { x: safeZone.left + 2, y: by + 2, w: innerW - 4, h: bandH - 4 },
      });
    }
    nodes.push({
      id: `brut_band_line_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      stroke: black,
      strokeWidth: 3,
      rect: { x: safeZone.left, y: by + bandH, w: innerW, h: 3 },
    });
    nodes.push(
      fitTextNode({
        id: `brut_headline_${idx}`,
        type: "text",
        role: idx === 0 ? "headline" : "subheadline",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: line.toUpperCase(),
        effectiveBgColor: bg,
        rect: { x: safeZone.left + 26, y: by + 22, w: innerW - 52, h: bandH - 36 },
        style: {
          fontFamily: "Nimbus Sans Narrow",
          fontSize: 146,
          minFontSize: 82,
          maxFontSize: 152,
          fontWeight: 900,
          lineHeight: 0.92,
          letterSpacingEm: -0.02,
          color: fg,
          align: "left",
          uppercase: true,
          maxLines: 1,
        },
      }).node
    );
  });

  // Zona inferior dividida en 2 celdas (Izq: Manifiesto / Der: Precio brutal)
  const lowerY = topY + row1H + bandH * 3;
  const footerH = 74;
  const midH = totalH - row1H - bandH * 3 - footerH;
  const splitX = safeZone.left + Math.round(innerW * 0.56);

  nodes.push({
    id: "brut_mid_v",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: black,
    strokeWidth: 3,
    rect: { x: splitX, y: lowerY, w: 0, h: midH },
  });
  nodes.push({
    id: "brut_foot_h",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: black,
    strokeWidth: 3,
    rect: { x: safeZone.left, y: lowerY + midH, w: innerW, h: 3 },
  });

  nodes.push(
    fitTextNode({
      id: "brut_manifesto",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.manifesto,
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + 26, y: lowerY + 34, w: splitX - safeZone.left - 52, h: midH - 60 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 19,
        minFontSize: 15,
        maxFontSize: 20,
        fontWeight: 600,
        lineHeight: 1.45,
        letterSpacingEm: -0.01,
        color: black,
        align: "left",
        maxLines: 6,
      },
    }).node
  );

  const pCellW = safeZone.left + innerW - splitX;
  nodes.push(
    fitTextNode({
      id: "brut_price_unit",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.priceUnit.toUpperCase(),
      effectiveBgColor: concrete,
      rect: { x: splitX + 24, y: lowerY + 34, w: pCellW - 48, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.12,
        color: black,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "brut_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: concrete,
      rect: { x: splitX + 24, y: lowerY + 74, w: pCellW - 48, h: 120 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 118,
        minFontSize: 72,
        maxFontSize: 124,
        fontWeight: 900,
        lineHeight: 0.92,
        letterSpacingEm: -0.03,
        color: black,
        align: "left",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "brut_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: concrete,
      rect: { x: splitX + 24, y: lowerY + 206, w: pCellW - 48, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 21,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: black,
        align: "left",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer celda inferior
  const footY = lowerY + midH + 24;
  nodes.push(
    fitTextNode({
      id: "brut_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + 24, y: footY, w: innerW * 0.46, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: black,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "brut_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46 - 24, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: black,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `brutalist_${params.brand.brandId}_${params.seed ?? 10}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "brutalist_concrete_typo",
    format,
    polarity: "light",
    seed: params.seed ?? 10,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: concrete, paperGrain: 0.04 },
    grid: { kind: "modular", columns: 2, rows: 6, gutter: 0, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.4.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 11. BOTANICAL APOTHECARY LABEL (Aesop / Buly 1803 / Diptyque)
 * ============================================================================ */
export function buildBotanicalApothecaryPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  formulaNumber: string; // ej. "N° 014 · 50 ML"
  productName: string;
  botanicalLatin: string;
  notes: string;
  ingredients: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const parchment = "#f3ecdf";
  const ink = "#1a261f";
  const sage = "#536355";
  const brass = "#8c6c3b";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Doble etiqueta rectangular de botica clásica
  nodes.push({
    id: "apo_border_outer",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: "none",
    stroke: ink,
    strokeWidth: 2,
    rect: { x: 52, y: 52, w: width - 104, h: height - 104 },
  });
  nodes.push({
    id: "apo_border_inner",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: "none",
    stroke: ink,
    strokeWidth: 0.7,
    rect: { x: 64, y: 64, w: width - 128, h: height - 128 },
  });

  // Medallón ovalado estilo Diptyque / Buly 1803 en la mitad superior
  const ovalW = 540;
  const ovalH = 380;
  const ovalX = (width - ovalW) * 0.5;
  const ovalY = safeZone.top + 88;
  nodes.push({
    id: "apo_oval_outer",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "circle",
    fill: "#ebe3d2",
    stroke: ink,
    strokeWidth: 1.8,
    rect: { x: ovalX, y: ovalY, w: ovalW, h: ovalH },
  });
  nodes.push({
    id: "apo_oval_inner",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "circle",
    fill: "none",
    stroke: brass,
    strokeWidth: 0.9,
    rect: { x: ovalX + 12, y: ovalY + 12, w: ovalW - 24, h: ovalH - 24 },
  });

  // Top brand header
  nodes.push(
    fitTextNode({
      id: "apo_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: `${params.brand.name}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: parchment,
      rect: { x: safeZone.left + 20, y: safeZone.top + 12, w: innerW - 40, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: ink,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Contenido dentro del medallón ovalado
  nodes.push(
    fitTextNode({
      id: "apo_formula",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.formulaNumber.toUpperCase(),
      effectiveBgColor: "#ebe3d2",
      rect: { x: ovalX + 70, y: ovalY + 72, w: ovalW - 140, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.2,
        color: sage,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "apo_product",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.productName,
      effectiveBgColor: "#ebe3d2",
      rect: { x: ovalX + 46, y: ovalY + 114, w: ovalW - 92, h: 136 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 58,
        minFontSize: 38,
        maxFontSize: 62,
        fontWeight: 700,
        lineHeight: 1.04,
        letterSpacingEm: -0.01,
        color: ink,
        align: "center",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "apo_latin",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.botanicalLatin,
      effectiveBgColor: "#ebe3d2",
      rect: { x: ovalX + 64, y: ovalY + 266, w: ovalW - 128, h: 32 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 21,
        minFontSize: 16,
        maxFontSize: 22,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: sage,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  // Tabla clínica estilo Aesop debajo del medallón (dividida por hairlines horizontales)
  const specY = ovalY + ovalH + 64;
  const specX = safeZone.left + 40;
  const specW = innerW - 80;

  nodes.push({
    id: "apo_r1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 1.2,
    rect: { x: specX, y: specY, w: specW, h: 1.2 },
  });

  nodes.push(
    fitTextNode({
      id: "apo_notes_label",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: "NOTAS AROMÁTICAS & USO",
      effectiveBgColor: parchment,
      rect: { x: specX, y: specY + 22, w: specW, h: 20 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: sage,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "apo_notes_val",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.notes,
      effectiveBgColor: parchment,
      rect: { x: specX, y: specY + 52, w: specW, h: 66 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 22,
        minFontSize: 17,
        maxFontSize: 23,
        fontWeight: 400,
        lineHeight: 1.38,
        letterSpacingEm: 0,
        color: ink,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push({
    id: "apo_r2",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 0.8,
    opacity: 0.6,
    rect: { x: specX, y: specY + 138, w: specW, h: 0.8 },
  });

  // Fila de ingredientes (izq) y Precio (der)
  nodes.push(
    fitTextNode({
      id: "apo_ing_label",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: "ACTIVOS PRINCIPALES",
      effectiveBgColor: parchment,
      rect: { x: specX, y: specY + 162, w: specW * 0.6, h: 20 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: sage,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "apo_ing_val",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.ingredients,
      effectiveBgColor: parchment,
      rect: { x: specX, y: specY + 192, w: specW * 0.6, h: 64 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 500,
        lineHeight: 1.45,
        letterSpacingEm: 0.01,
        color: ink,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "apo_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: parchment,
      rect: { x: specX + specW * 0.64, y: specY + 162, w: specW * 0.36, h: 66 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 60,
        minFontSize: 42,
        maxFontSize: 64,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.01,
        color: ink,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "apo_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: parchment,
      rect: { x: specX + specW * 0.64, y: specY + 234, w: specW * 0.36, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: sage,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer botica
  const footY = height - safeZone.bottom - 52;
  nodes.push({
    id: "apo_r3",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 1.2,
    rect: { x: specX, y: footY - 22, w: specW, h: 1.2 },
  });
  nodes.push(
    fitTextNode({
      id: "apo_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: parchment,
      rect: { x: specX, y: footY, w: specW * 0.54, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: ink,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "apo_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: parchment,
      rect: { x: specX + specW * 0.54, y: footY, w: specW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: sage,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `apothecary_${params.brand.brandId}_${params.seed ?? 11}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "botanical_apothecary_print",
    format,
    polarity: "light",
    seed: params.seed ?? 11,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: parchment, paperGrain: 0.04 },
    grid: { kind: "golden", columns: 1, rows: 10, gutter: 18, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.4.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 12. KINETIC SPORT STRIPES (Lance Wyman Mexico '68 / Fortunato Depero)
 * ============================================================================ */
export function buildKineticSportPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  eventTag: string;
  bigNumber: string; // ej. "10K"
  headline: string;
  dateVenue: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const midnight = "#0c1220";
  const cobalt = "#1b55f5";
  const signalRed = "#e62e2d";
  const white = "#f7f9fc";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Franjas diagonales paralelas de velocidad (homenaje a Lance Wyman Mexico '68)
  const stripeColors = [cobalt, white, signalRed, cobalt, white];
  stripeColors.forEach((col, i) => {
    const sy = 500 + i * 32;
    nodes.push({
      id: `kin_stripe_${i}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      rotationDeg: -11,
      shape: "rect",
      fill: col,
      opacity: col === white ? 0.14 : 0.9,
      rect: { x: -120, y: sy, w: width + 240, h: 18 },
    });
  });

  // Top bar
  nodes.push(
    fitTextNode({
      id: "kin_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.56, h: 28 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 900,
        fontStyle: "italic",
        lineHeight: 1.0,
        letterSpacingEm: 0.08,
        color: white,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "kin_tag",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.eventTag.toUpperCase(),
      effectiveBgColor: midnight,
      rect: { x: safeZone.left + innerW * 0.56, y: safeZone.top + 3, w: innerW * 0.44, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.12,
        color: "#8ab4ff",
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Número gigante de velocidad en cursiva condensada
  nodes.push(
    fitTextNode({
      id: "kin_big_num",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.bigNumber.toUpperCase(),
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: safeZone.top + 78, w: innerW, h: 310 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 280,
        minFontSize: 180,
        maxFontSize: 290,
        fontWeight: 900,
        fontStyle: "italic",
        lineHeight: 0.88,
        letterSpacingEm: -0.04,
        color: white,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular bajo las franjas cinéticas
  const lowerY = 740;
  nodes.push(
    fitTextNode({
      id: "kin_headline",
      type: "text",
      role: "subheadline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: lowerY, w: innerW, h: 155 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 74,
        minFontSize: 48,
        maxFontSize: 78,
        fontWeight: 900,
        fontStyle: "italic",
        lineHeight: 0.96,
        letterSpacingEm: 0.01,
        color: white,
        align: "left",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "kin_date",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.dateVenue,
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: lowerY + 186, w: innerW * 0.58, h: 96 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 20,
        minFontSize: 16,
        maxFontSize: 21,
        fontWeight: 600,
        lineHeight: 1.45,
        letterSpacingEm: 0.01,
        color: "#cbd5e1",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // Bloque rojo de inscripción
  const pW = 300;
  const pH = 148;
  const pX = width - safeZone.right - pW;
  const pY = lowerY + 178;
  nodes.push({
    id: "kin_price_box",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: "#c22020",
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "kin_price_kicker",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: "INSCRIPCIÓN",
      effectiveBgColor: "#c22020",
      rect: { x: pX + 20, y: pY + 16, w: pW - 40, h: 20 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: white,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "kin_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: "#c22020",
      rect: { x: pX + 20, y: pY + 42, w: pW - 40, h: 64 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 900,
        fontStyle: "italic",
        lineHeight: 0.96,
        letterSpacingEm: -0.02,
        color: white,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "kin_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: "#c22020",
      rect: { x: pX + 20, y: pY + 112, w: pW - 40, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: white,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer
  const footY = height - safeZone.bottom - 34;
  nodes.push(
    fitTextNode({
      id: "kin_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.54, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: white,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "kin_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: midnight,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: "#8ab4ff",
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `kinetic_${params.brand.brandId}_${params.seed ?? 12}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "kinetic_sport_stripes",
    format,
    polarity: "dark",
    seed: params.seed ?? 12,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: midnight, paperGrain: 0.025 },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.4.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 13. MEDITERRANEAN AZULEJO COASTAL (Positano / Lisbon Ceramic / Jacquemus)
 * ============================================================================ */
export function buildMediterraneanAzulejoPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  headline: string;
  subtitle: string;
  items: MenuItemData[];
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const whitewash = "#f8f5ee";
  const majolica = "#164396";
  const lemon = "#eab71d";
  const terracotta = "#ba4a2a";
  const ink = "#13213c";
  const nodes: SceneNode[] = [];

  // Cenefas geométricas de Azulejo arriba y abajo
  nodes.push({
    id: "azu_frieze_top",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "path",
    fill: "none",
    stroke: majolica,
    strokeWidth: 1.6,
    rect: { x: 40, y: 40, w: width - 80, h: 42 },
    pathData: buildAzulejoFriezePath(40, 40, width - 80, 42),
  });
  nodes.push({
    id: "azu_frieze_bot",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "path",
    fill: "none",
    stroke: majolica,
    strokeWidth: 1.6,
    rect: { x: 40, y: height - 82, w: width - 80, h: 42 },
    pathData: buildAzulejoFriezePath(40, height - 82, width - 80, 42),
  });

  // Sol limón minimalista sobre el título
  nodes.push({
    id: "azu_lemon_dot",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "circle",
    fill: lemon,
    rect: { x: width * 0.5 - 22, y: safeZone.top + 30, w: 44, h: 44 },
  });

  nodes.push(
    fitTextNode({
      id: "azu_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: `${params.brand.name}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: whitewash,
      rect: { x: safeZone.left, y: safeZone.top + 96, w: innerW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: majolica,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "azu_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: whitewash,
      rect: { x: safeZone.left, y: safeZone.top + 132, w: innerW, h: 88 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 70,
        minFontSize: 48,
        maxFontSize: 76,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.04,
        letterSpacingEm: -0.01,
        color: majolica,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "azu_subtitle",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subtitle,
      effectiveBgColor: whitewash,
      rect: { x: safeZone.left + 60, y: safeZone.top + 226, w: innerW - 120, h: 36 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 20,
        minFontSize: 16,
        maxFontSize: 22,
        fontWeight: 400,
        lineHeight: 1.3,
        letterSpacingEm: 0.01,
        color: terracotta,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  // Separador con estrella
  const sepY = safeZone.top + 286;
  nodes.push({
    id: "azu_sep",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: majolica,
    strokeWidth: 1.2,
    opacity: 0.5,
    rect: { x: safeZone.left + 80, y: sepY, w: innerW - 160, h: 1.2 },
  });
  nodes.push({
    id: "azu_star",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "path",
    fill: terracotta,
    rect: { x: width * 0.5 - 10, y: sepY - 10, w: 20, h: 20 },
    pathData: buildFourPointStarPath(width * 0.5, sepY, 10),
  });

  // 4 platos mediterráneos en composición de 2 columnas (2×2 aireado)
  const formatted = formatMenuItemsBcv(params.items.slice(0, 4), params.bcvRate, "exact_2dec");
  const colGap = 48;
  const colW = (innerW - colGap) * 0.5;
  const gridY = sepY + 56;
  const rowH = 260;

  formatted.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = safeZone.left + col * (colW + colGap);
    const cy = gridY + row * rowH;

    // Borde superior azul fino en cada plato
    nodes.push({
      id: `azu_item_top_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      stroke: majolica,
      strokeWidth: 2,
      rect: { x: cx, y: cy, w: 56, h: 2 },
    });

    nodes.push(
      fitTextNode({
        id: `azu_item_name_${idx}`,
        type: "text",
        role: "body",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: item.name,
        effectiveBgColor: whitewash,
        rect: { x: cx, y: cy + 20, w: colW, h: 66 },
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 30,
          minFontSize: 22,
          maxFontSize: 32,
          fontWeight: 700,
          lineHeight: 1.12,
          letterSpacingEm: -0.005,
          color: ink,
          align: "left",
          maxLines: 2,
        },
      }).node
    );

    if (item.description) {
      nodes.push(
        fitTextNode({
          id: `azu_item_desc_${idx}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 12,
          locked: true,
          text: item.description,
          effectiveBgColor: whitewash,
          rect: { x: cx, y: cy + 94, w: colW, h: 58 },
          style: {
            fontFamily: "Noto Serif",
            fontSize: 17,
            minFontSize: 14,
            maxFontSize: 18,
            fontWeight: 400,
            lineHeight: 1.38,
            letterSpacingEm: 0,
            color: "#3c4b66",
            align: "left",
            maxLines: 2,
          },
        }).node
      );
    }

    nodes.push(
      fitTextNode({
        id: `azu_item_price_${idx}`,
        type: "text",
        role: "price_primary",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: `${item.formatted.usdText}  ·  ${item.formatted.bsText}`,
        effectiveBgColor: whitewash,
        rect: { x: cx, y: cy + 168, w: colW, h: 32 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 19,
          minFontSize: 15,
          maxFontSize: 20,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0,
          color: majolica,
          align: "left",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );
  });

  // Footer
  const footY = height - safeZone.bottom - 52;
  nodes.push(
    fitTextNode({
      id: "azu_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: whitewash,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.54, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: ink,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "azu_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: whitewash,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: majolica,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `azulejo_${params.brand.brandId}_${params.seed ?? 13}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "mediterranean_azulejo",
    format,
    polarity: "light",
    seed: params.seed ?? 13,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: whitewash, paperGrain: 0.032 },
    grid: { kind: "modular", columns: 2, rows: 6, gutter: 48, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.4.0",
      createdAt: new Date().toISOString(),
    },
  };
}
