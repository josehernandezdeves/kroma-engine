/**
 * Kroma Render Core (KRC) — 10 New Studio Styles, Part B (Styles 14–18)
 *   14. newspaper_broadsheet      — Financial Times Salmon / NYT / Monocle (multi-column)
 *   15. citypop_80s_memphis       — Hiroshi Nagai / Sony Walkman / Memphis Milano
 *   16. pop_opart_60s             — Milton Glaser / Bridget Riley / Carnaby St.
 *   17. scandinavian_catalog      — Kinfolk / Muji / HAY Copenhagen (calm spec sheet)
 *   18. tropical_modernism_latam  — Carlos Cruz-Diez / Jesús Soto / Gerd Leufert (Venezuela!)
 */

import type { BrandDNA } from "../contracts/brand.ts";
import type {
  CanvasFormatId,
  SceneGraph,
  SceneNode,
} from "../contracts/scene.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import {
  buildKineticBarsNodes,
  buildMemphisZigzagPath,
  buildOpArtWavesPath,
  buildSlicedSunPath,
} from "../vectors/vectorSynthesizer.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/* ============================================================================
 * 14. NEWSPAPER BROADSHEET (Financial Times Salmon / NYT / Monocle)
 * ============================================================================ */
export function buildNewspaperBroadsheetPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  editionMeta: string; // ej. "VOL. IV · N° 21 · MARGARITA"
  headline: string;
  deck: string;
  colLeft: string;
  colRight: string;
  couponTitle: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  // FT Salmon-Pink iconic broadsheet paper!
  const ftPaper = "#f7e8da";
  const ink = "#161412";
  const burgundy = "#8a1c28";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Masthead del periódico (cabecera clásica)
  nodes.push(
    fitTextNode({
      id: "news_masthead",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.brand.name,
      effectiveBgColor: ftPaper,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW, h: 68 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 56,
        minFontSize: 40,
        maxFontSize: 60,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.015,
        color: ink,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  // Doble regla + cinta de edición
  const metaY = safeZone.top + 74;
  nodes.push({
    id: "news_r1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 2.8,
    rect: { x: safeZone.left, y: metaY, w: innerW, h: 2.8 },
  });
  nodes.push(
    fitTextNode({
      id: "news_meta",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: `${params.editionMeta}   ·   ${buildBcvStamp(params.bcvRate, params.bcvDate)}`.toUpperCase(),
      effectiveBgColor: ftPaper,
      rect: { x: safeZone.left, y: metaY + 12, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: burgundy,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push({
    id: "news_r2",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 1,
    rect: { x: safeZone.left, y: metaY + 42, w: innerW, h: 1 },
  });

  // Titular de primera plana (span completo)
  const headY = metaY + 66;
  nodes.push(
    fitTextNode({
      id: "news_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: ftPaper,
      rect: { x: safeZone.left, y: headY, w: innerW, h: 175 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 78,
        minFontSize: 52,
        maxFontSize: 82,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: ink,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Standfirst / Deck en cursiva
  nodes.push(
    fitTextNode({
      id: "news_deck",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.deck,
      effectiveBgColor: ftPaper,
      rect: { x: safeZone.left, y: headY + 186, w: innerW, h: 66 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 25,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.3,
        letterSpacingEm: 0,
        color: "#3b342d",
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Regla divisoria + 2 columnas periodísticas
  const colY = headY + 278;
  const colGap = 44;
  const colW = (innerW - colGap) * 0.5;
  nodes.push({
    id: "news_r3",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 1,
    rect: { x: safeZone.left, y: colY - 18, w: innerW, h: 1 },
  });
  nodes.push({
    id: "news_vdiv",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 0.9,
    opacity: 0.6,
    rect: { x: safeZone.left + colW + colGap * 0.5, y: colY, w: 0, h: 175 },
  });

  nodes.push(
    fitTextNode({
      id: "news_col_l",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.colLeft,
      effectiveBgColor: ftPaper,
      rect: { x: safeZone.left, y: colY + 6, w: colW, h: 245 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 20,
        minFontSize: 16,
        maxFontSize: 21,
        fontWeight: 400,
        lineHeight: 1.48,
        letterSpacingEm: 0,
        color: ink,
        align: "left",
        maxLines: 7,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "news_col_r",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.colRight,
      effectiveBgColor: ftPaper,
      rect: { x: safeZone.left + colW + colGap, y: colY + 6, w: colW, h: 245 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 20,
        minFontSize: 16,
        maxFontSize: 21,
        fontWeight: 400,
        lineHeight: 1.48,
        letterSpacingEm: 0,
        color: ink,
        align: "left",
        maxLines: 7,
      },
    }).node
  );

  // Cupón recortable clasificado inferior (borde punteado de imprenta)
  const coupY = height - safeZone.bottom - 246;
  const coupH = 176;
  nodes.push({
    id: "news_coupon_box",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 8,
    locked: true,
    shape: "rect",
    fill: "#f1dcc9",
    stroke: ink,
    strokeWidth: 2,
    strokeDasharray: "10 7",
    rect: { x: safeZone.left, y: coupY, w: innerW, h: coupH },
  });

  nodes.push(
    fitTextNode({
      id: "news_coupon_kicker",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: "CUPÓN DE PRIMERA EDICIÓN · RECORTA O MUESTRA EN CAJA",
      effectiveBgColor: "#f1dcc9",
      rect: { x: safeZone.left + 28, y: coupY + 24, w: innerW * 0.62, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.08,
        color: burgundy,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "news_coupon_title",
      type: "text",
      role: "body",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.couponTitle,
      effectiveBgColor: "#f1dcc9",
      rect: { x: safeZone.left + 28, y: coupY + 58, w: innerW * 0.62, h: 90 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 34,
        minFontSize: 24,
        maxFontSize: 36,
        fontWeight: 700,
        lineHeight: 1.15,
        letterSpacingEm: -0.01,
        color: ink,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "news_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: "#f1dcc9",
      rect: { x: safeZone.left + innerW * 0.66, y: coupY + 34, w: innerW * 0.34 - 28, h: 72 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: burgundy,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "news_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: "#f1dcc9",
      rect: { x: safeZone.left + innerW * 0.66, y: coupY + 114, w: innerW * 0.34 - 28, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: ink,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer
  const footY = height - safeZone.bottom - 34;
  nodes.push(
    fitTextNode({
      id: "news_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: ftPaper,
      rect: { x: safeZone.left, y: footY, w: innerW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.08,
        color: ink,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `news_${params.brand.brandId}_${params.seed ?? 14}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "newspaper_broadsheet",
    format,
    polarity: "light",
    seed: params.seed ?? 14,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: ftPaper, paperGrain: 0.042 },
    grid: { kind: "12col", columns: 2, rows: 10, gutter: 44, margin: safeZone },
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
 * 15. 1980s CITY POP / HIROSHI NAGAI + MEMPHIS PRINT (Cero Cyberpunk IA!)
 * ============================================================================ */
export function buildCityPop80sPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  catalogTag: string;
  headline: string;
  subheadline: string;
  specs: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const cream = "#f6f1e4";
  const indigo = "#19244a";
  const turq = "#009ea3";
  const coral = "#e84c5c";
  const sun = "#f5b027";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Horizonte piscina / cielo estilo Hiroshi Nagai (dos bloques planos)
  const artY = safeZone.top + 68;
  const artH = 440;
  nodes.push({
    id: "cp_sky",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: indigo,
    rect: { x: safeZone.left, y: artY, w: innerW, h: artH * 0.68 },
  });
  nodes.push({
    id: "cp_pool",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: turq,
    rect: { x: safeZone.left, y: artY + artH * 0.68, w: innerW, h: artH * 0.32 },
  });
  // Sol rebanado geométrico estilo 80s
  nodes.push({
    id: "cp_sun",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "path",
    fill: sun,
    rect: { x: width * 0.5 - 125, y: artY + 46, w: 250, h: 250 },
    pathData: buildSlicedSunPath(width * 0.5, artY + 172, 124),
  });
  // Zigzag Memphis Milano en coral
  nodes.push({
    id: "cp_zigzag",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "path",
    fill: "none",
    stroke: coral,
    strokeWidth: 7,
    rect: { x: safeZone.left + 44, y: artY + artH - 42, w: 220, h: 32 },
    pathData: buildMemphisZigzagPath(safeZone.left + 44, artY + artH - 22, 10, 22, 22),
  });

  // Cabecera estilo cassette Sony Walkman 1984
  nodes.push(
    fitTextNode({
      id: "cp_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.54, h: 28 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: indigo,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "cp_cat",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.catalogTag.toUpperCase(),
      effectiveBgColor: cream,
      rect: { x: safeZone.left + innerW * 0.54, y: safeZone.top + 3, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.12,
        color: coral,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular geométrico limpio
  const lowerY = artY + artH + 46;
  nodes.push(
    fitTextNode({
      id: "cp_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: lowerY, w: innerW, h: 175 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 84,
        minFontSize: 54,
        maxFontSize: 90,
        fontWeight: 700,
        lineHeight: 0.96,
        letterSpacingEm: -0.02,
        color: indigo,
        align: "left",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "cp_subhead",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: lowerY + 188, w: innerW * 0.58, h: 76 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 24,
        fontWeight: 600,
        lineHeight: 1.32,
        letterSpacingEm: 0,
        color: "#2b3556",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "cp_specs",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.specs,
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: lowerY + 284, w: innerW * 0.58, h: 52 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.4,
        letterSpacingEm: 0.04,
        color: indigo,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Etiqueta Hi-Fi de precio en índigo + borde coral
  const pW = 300;
  const pH = 148;
  const pX = width - safeZone.right - pW;
  const pY = lowerY + 190;
  nodes.push({
    id: "cp_price_box",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: indigo,
    hardShadow: { dx: 8, dy: 8, color: coral },
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "cp_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: indigo,
      rect: { x: pX + 20, y: pY + 24, w: pW - 40, h: 68 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: sun,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "cp_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: indigo,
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
      id: "cp_foot_l",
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
        color: indigo,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "cp_bcv",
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
        color: indigo,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `citypop_${params.brand.brandId}_${params.seed ?? 15}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "citypop_80s_memphis",
    format,
    polarity: "light",
    seed: params.seed ?? 15,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: cream, paperGrain: 0.03 },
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
 * 16. 1960s POP & OP-ART (Milton Glaser / Bridget Riley / Carnaby Street)
 * ============================================================================ */
export function buildPopOpArt60sPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const plum = "#241030";
  const tangerine = "#f26a21";
  const marigold = "#f4b926";
  const cream = "#faf2e1";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Ondas Op-Art concéntricas (Bridget Riley / Milton Glaser) en el centro
  nodes.push({
    id: "pop_waves_1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "path",
    fill: "none",
    stroke: tangerine,
    strokeWidth: 7,
    rect: { x: 0, y: 470, w: width, h: 250 },
    pathData: buildOpArtWavesPath(0, 495, width, 6, 36, 42),
  });
  nodes.push({
    id: "pop_waves_2",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "path",
    fill: "none",
    stroke: marigold,
    strokeWidth: 4,
    rect: { x: 0, y: 486, w: width, h: 250 },
    pathData: buildOpArtWavesPath(0, 513, width, 6, 36, 42),
  });

  // Top meta
  nodes.push(
    fitTextNode({
      id: "pop_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: plum,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.56, h: 28 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 25,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.06,
        color: marigold,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "pop_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: plum,
      rect: { x: safeZone.left + innerW * 0.56, y: safeZone.top + 3, w: innerW * 0.44, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: cream,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular chunky 60s URW Bookman gigante
  nodes.push(
    fitTextNode({
      id: "pop_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: plum,
      rect: { x: safeZone.left, y: safeZone.top + 86, w: innerW, h: 280 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 114,
        minFontSize: 72,
        maxFontSize: 120,
        fontWeight: 700,
        lineHeight: 0.94,
        letterSpacingEm: -0.025,
        color: cream,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Zona inferior crema Pop-Art con borde grueso marigold
  const cardY = 768;
  const cardH = 382;
  nodes.push({
    id: "pop_card",
    type: "shape",
    role: "menu_item",
    priority: 3,
    zIndex: 8,
    locked: true,
    shape: "rect",
    fill: cream,
    stroke: marigold,
    strokeWidth: 5,
    radius: 26,
    rect: { x: safeZone.left, y: cardY, w: innerW, h: cardH },
  });

  nodes.push(
    fitTextNode({
      id: "pop_subhead",
      type: "text",
      role: "subheadline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: cream,
      rect: { x: safeZone.left + 44, y: cardY + 42, w: innerW - 96, h: 130 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 30,
        minFontSize: 22,
        maxFontSize: 31,
        fontWeight: 700,
        lineHeight: 1.24,
        letterSpacingEm: -0.01,
        color: plum,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // Pill de precio Pop-Art en plum profundo
  const pillW = 420;
  const pillH = 110;
  nodes.push({
    id: "pop_price_pill",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "pill",
    fill: plum,
    rect: { x: safeZone.left + 44, y: cardY + 216, w: pillW, h: pillH },
  });
  nodes.push(
    fitTextNode({
      id: "pop_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${dual.usdText}  ·  ${dual.bsText}`,
      effectiveBgColor: plum,
      rect: { x: safeZone.left + 68, y: cardY + 246, w: pillW - 48, h: 48 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 34,
        minFontSize: 22,
        maxFontSize: 38,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.01,
        color: marigold,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "pop_bcv_inline",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: cream,
      rect: { x: safeZone.left + 490, y: cardY + 258, w: innerW - 534, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: plum,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer
  const footY = height - safeZone.bottom - 34;
  nodes.push(
    fitTextNode({
      id: "pop_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: plum,
      rect: { x: safeZone.left, y: footY, w: innerW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.06,
        color: cream,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `pop60s_${params.brand.brandId}_${params.seed ?? 16}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "pop_opart_60s",
    format,
    polarity: "dark",
    seed: params.seed ?? 16,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: plum, paperGrain: 0.032 },
    grid: { kind: "golden", columns: 1, rows: 10, gutter: 20, margin: safeZone },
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
 * 17. SCANDINAVIAN CATALOG (Kinfolk / Muji / HAY Copenhagen)
 * ============================================================================ */
export function buildScandinavianCatalogPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  collectionTag: string;
  objectName: string;
  description: string;
  specs: Array<[string, string]>;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const oat = "#f2eee6";
  const stone = "#e4ddd0";
  const clay = "#9e6443";
  const charcoal = "#21201d";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Cabecera nórdica ultra-tranquila
  nodes.push(
    fitTextNode({
      id: "sc_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: oat,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.5, h: 24 },
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.28,
        color: charcoal,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "sc_col",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.collectionTag.toUpperCase(),
      effectiveBgColor: oat,
      rect: { x: safeZone.left + innerW * 0.5, y: safeZone.top + 2, w: innerW * 0.5, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 500,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: "#5e5950",
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Bloque arquitectónico piedra con diagrama geométrico minimalista de silla/objeto
  const heroY = safeZone.top + 54;
  const heroH = 490;
  nodes.push({
    id: "sc_stone_box",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: stone,
    rect: { x: safeZone.left, y: heroY, w: innerW, h: heroH },
  });
  // Ilustración lineal minimalista de objeto de diseño nórdico (lámpara/arco geométrico HAY)
  const cx = width * 0.5;
  nodes.push({
    id: "sc_lamp_dome",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "path",
    fill: clay,
    rect: { x: cx - 150, y: heroY + 95, w: 300, h: 150 },
    pathData: `M ${cx - 150} ${heroY + 245} A 150 150 0 0 1 ${cx + 150} ${heroY + 245} Z`,
  });
  nodes.push({
    id: "sc_lamp_stem",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "rect",
    fill: charcoal,
    rect: { x: cx - 7, y: heroY + 245, w: 14, h: 155 },
  });
  nodes.push({
    id: "sc_lamp_base",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "rect",
    fill: charcoal,
    radius: 5,
    rect: { x: cx - 86, y: heroY + 394, w: 172, h: 16 },
  });

  // Ficha técnica Muji / Kinfolk
  const infoY = heroY + heroH + 54;
  nodes.push(
    fitTextNode({
      id: "sc_name",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.objectName,
      effectiveBgColor: oat,
      rect: { x: safeZone.left, y: infoY, w: innerW * 0.68, h: 66 },
      style: {
        fontFamily: "Noto Sans",
        fontSize: 48,
        minFontSize: 34,
        maxFontSize: 52,
        fontWeight: 300,
        lineHeight: 1.08,
        letterSpacingEm: -0.02,
        color: charcoal,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "sc_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: oat,
      rect: { x: safeZone.left + innerW * 0.7, y: infoY + 4, w: innerW * 0.3, h: 52 },
      style: {
        fontFamily: "Noto Sans",
        fontSize: 46,
        minFontSize: 32,
        maxFontSize: 50,
        fontWeight: 600,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: charcoal,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "sc_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: oat,
      rect: { x: safeZone.left + innerW * 0.7, y: infoY + 62, w: innerW * 0.3, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: "#5e5950",
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "sc_desc",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.description,
      effectiveBgColor: oat,
      rect: { x: safeZone.left, y: infoY + 76, w: innerW * 0.66, h: 64 },
      style: {
        fontFamily: "Noto Sans",
        fontSize: 19,
        minFontSize: 15,
        maxFontSize: 20,
        fontWeight: 400,
        lineHeight: 1.45,
        letterSpacingEm: 0,
        color: "#4d4942",
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Tabla minimalista de especificaciones (3 filas con hairlines finas)
  const tblY = infoY + 178;
  params.specs.slice(0, 3).forEach(([k, v], idx) => {
    const ry = tblY + idx * 54;
    nodes.push({
      id: `sc_line_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      stroke: charcoal,
      strokeWidth: 0.7,
      opacity: 0.3,
      rect: { x: safeZone.left, y: ry, w: innerW, h: 0.7 },
    });
    nodes.push(
      fitTextNode({
        id: `sc_k_${idx}`,
        type: "text",
        role: "kicker",
        priority: 4,
        zIndex: 10,
        locked: true,
        text: k.toUpperCase(),
        effectiveBgColor: oat,
        rect: { x: safeZone.left, y: ry + 16, w: innerW * 0.36, h: 22 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 13,
          minFontSize: 11,
          maxFontSize: 14,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: "#5e5950",
          align: "left",
          uppercase: true,
          maxLines: 1,
        },
      }).node
    );
    nodes.push(
      fitTextNode({
        id: `sc_v_${idx}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 10,
        locked: true,
        text: v,
        effectiveBgColor: oat,
        rect: { x: safeZone.left + innerW * 0.38, y: ry + 14, w: innerW * 0.62, h: 26 },
        style: {
          fontFamily: "Noto Sans",
          fontSize: 18,
          minFontSize: 14,
          maxFontSize: 19,
          fontWeight: 500,
          lineHeight: 1.2,
          letterSpacingEm: 0,
          color: charcoal,
          align: "right",
          maxLines: 1,
        },
      }).node
    );
  });

  // Footer
  const footY = height - safeZone.bottom - 34;
  nodes.push(
    fitTextNode({
      id: "sc_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: oat,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.54, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: charcoal,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "sc_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: oat,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: "#5e5950",
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `scandi_${params.brand.brandId}_${params.seed ?? 17}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "scandinavian_catalog",
    format,
    polarity: "light",
    seed: params.seed ?? 17,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: oat, paperGrain: 0.028 },
    grid: { kind: "modular", columns: 2, rows: 10, gutter: 24, margin: safeZone },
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
 * 18. TROPICAL MODERNISM LATAM (Carlos Cruz-Diez / Jesús Soto / Gerd Leufert)
 * ============================================================================ */
export function buildTropicalModernismPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  museumTag: string;
  headline: string;
  subheadline: string;
  dates: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const galleryWhite = "#f5f2ea";
  const carbon = "#131313";
  const emerald = "#0d6e4c";
  const caribbean = "#008793";
  const sunGold = "#e6a419";
  const coral = "#d4422c";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Cabecera estilo afiche de museo Gerd Leufert (Museo de Bellas Artes Caracas)
  nodes.push(
    fitTextNode({
      id: "tm_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: galleryWhite,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.56, h: 28 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 21,
        minFontSize: 16,
        maxFontSize: 23,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: carbon,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "tm_tag",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.museumTag.toUpperCase(),
      effectiveBgColor: galleryWhite,
      rect: { x: safeZone.left + innerW * 0.56, y: safeZone.top + 3, w: innerW * 0.44, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.12,
        color: emerald,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Banda cinética homenaje a Carlos Cruz-Diez (Physichromie): barras verticales cromáticas!
  const kineticY = safeZone.top + 64;
  const kineticH = 420;
  nodes.push(
    ...buildKineticBarsNodes({
      idPrefix: "tm_physichromie",
      x: safeZone.left,
      y: kineticY,
      w: innerW,
      h: kineticH,
      colors: [carbon, emerald, sunGold, caribbean, coral, carbon, caribbean, emerald, coral, sunGold],
      barWidth: 11,
      gap: 5,
      zIndex: 3,
    })
  );

  // Cuadrado negro flotante asimétrico estilo Jesús Soto sobre la trama cinética (crea profundidad óptica)
  nodes.push({
    id: "tm_soto_square",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 6,
    shape: "rect",
    fill: carbon,
    rect: { x: safeZone.left + innerW - 250, y: kineticY + 95, w: 210, h: 210 },
  });
  nodes.push({
    id: "tm_soto_accent",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 7,
    shape: "rect",
    fill: sunGold,
    rect: { x: safeZone.left + innerW - 210, y: kineticY + 135, w: 130, h: 130 },
  });

  // Regla negra fuerte
  const lowerY = kineticY + kineticH + 38;
  nodes.push({
    id: "tm_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "rect",
    fill: carbon,
    rect: { x: safeZone.left, y: lowerY, w: innerW, h: 5 },
  });

  // Titular monumental moderno latinoamericano
  nodes.push(
    fitTextNode({
      id: "tm_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: galleryWhite,
      rect: { x: safeZone.left, y: lowerY + 32, w: innerW, h: 175 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 80,
        minFontSize: 52,
        maxFontSize: 86,
        fontWeight: 900,
        lineHeight: 0.98,
        letterSpacingEm: -0.03,
        color: carbon,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "tm_subhead",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: galleryWhite,
      rect: { x: safeZone.left, y: lowerY + 224, w: innerW * 0.58, h: 74 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 24,
        fontWeight: 500,
        lineHeight: 1.34,
        letterSpacingEm: 0,
        color: "#2c2c2c",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "tm_dates",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.dates,
      effectiveBgColor: galleryWhite,
      rect: { x: safeZone.left, y: lowerY + 318, w: innerW * 0.58, h: 48 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.4,
        letterSpacingEm: 0.03,
        color: emerald,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Bloque de precio en esmeralda caribeño
  const pW = 300;
  const pH = 144;
  const pX = width - safeZone.right - pW;
  const pY = lowerY + 226;
  nodes.push({
    id: "tm_price_box",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: emerald,
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "tm_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: emerald,
      rect: { x: pX + 20, y: pY + 22, w: pW - 40, h: 68 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: galleryWhite,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "tm_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: emerald,
      rect: { x: pX + 20, y: pY + 98, w: pW - 40, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: galleryWhite,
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
      id: "tm_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: galleryWhite,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.54, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: carbon,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "tm_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: galleryWhite,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: emerald,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `tropical_${params.brand.brandId}_${params.seed ?? 18}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "tropical_modernism_latam",
    format,
    polarity: "light",
    seed: params.seed ?? 18,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: galleryWhite, paperGrain: 0.032 },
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
