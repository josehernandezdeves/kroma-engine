/**
 * Kroma Render Core (KRC) — Advanced Graphic Movements (v0.3)
 * 4 movimientos adicionales de diseño gráfico real:
 *   5. risograph_overprint_poster   — Risograph Duotone / Overprint Multiply + Halftones
 *   6. art_deco_nightlife_poster    — Art Deco 1920s (Stepped Frame + Sunburst + Oro metálico)
 *   7. bauhaus_constructivist       — Bauhaus (Triada primaria + Herbert Bayer lowercase + ejes)
 *   8. japanese_ma_story            — Editorial Japonés (Ma + Espina vertical -90° + IG Story 9:16)
 */

import { ensureReadableForeground } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type {
  CanvasFormatId,
  SceneGraph,
  SceneNode,
} from "../contracts/scene.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import {
  buildArtDecoSteppedFramePath,
  buildFourPointStarPath,
  buildHalftoneDotsPath,
  buildSunburstRaysPath,
} from "../vectors/vectorSynthesizer.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/* ============================================================================
 * 5. RISOGRAPH OVERPRINT POSTER (Multiply Ink Mixing + Coarse Halftones)
 * ============================================================================ */
export function buildRisographOverprintPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  editionTag: string;
  headline: string;
  subheadline: string;
  dateLine: string;
  venueLine: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  // 3 tintas planas Risograph sobre papel periódico cálido
  const newsprint = "#f4edd9";
  const inkBlue = "#1a3fc4";
  const inkCoral = "#ff4a38";
  const inkYellow = "#ffd12e";
  const inkDeep = "#121a3a";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const nodes: SceneNode[] = [];

  // Matriz Halftone gruesa (estilo tambor Riso 85 LPI) en tinta azul
  nodes.push({
    id: "riso_halftone_top",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "path",
    fill: inkBlue,
    opacity: 0.22,
    mixBlendMode: "multiply",
    rect: { x: safeZone.left, y: safeZone.top + 412, w: innerW, h: 410 },
    pathData: buildHalftoneDotsPath({
      x: safeZone.left,
      y: safeZone.top + 412,
      w: innerW,
      h: 410,
      step: 22,
      maxRadius: 7.2,
      direction: "radial",
    }),
  });

  // 3 formas geométricas con OVERPRINT (mix-blend-mode: multiply) → crean púrpura, naranja y verde reales!
  nodes.push({
    id: "riso_disc_yellow",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "circle",
    fill: inkYellow,
    opacity: 0.9,
    mixBlendMode: "multiply",
    rect: { x: 110, y: 492, w: 350, h: 350 },
  });
  nodes.push({
    id: "riso_disc_coral",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "circle",
    fill: inkCoral,
    opacity: 0.88,
    mixBlendMode: "multiply",
    rect: { x: 350, y: 452, w: 380, h: 380 },
  });
  nodes.push({
    id: "riso_disc_blue",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "circle",
    fill: inkBlue,
    opacity: 0.85,
    mixBlendMode: "multiply",
    rect: { x: 580, y: 518, w: 350, h: 350 },
  });

  // Barra superior de registro técnico Riso
  nodes.push(
    fitTextNode({
      id: "riso_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.55, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: inkBlue,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "riso_edition",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.editionTag.toUpperCase(),
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left + innerW * 0.56, y: safeZone.top + 2, w: innerW * 0.44, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.12,
        color: ensureReadableForeground(inkCoral, newsprint, 50, 3.5).color,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Doble línea de registro
  nodes.push({
    id: "riso_top_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 8,
    shape: "line",
    stroke: inkBlue,
    strokeWidth: 2.5,
    rect: { x: safeZone.left, y: safeZone.top + 42, w: innerW, h: 2.5 },
  });

  // Titular monumental con ligero desfase de plancha (misregistration de 4px en coral)
  const headBase = fitTextNode({
    id: "riso_headline",
    type: "text",
    role: "headline",
    priority: 5,
    zIndex: 13,
    locked: true,
    text: params.headline.toUpperCase(),
    effectiveBgColor: newsprint,
    rect: { x: safeZone.left, y: safeZone.top + 74, w: innerW, h: 245 },
    style: {
      fontFamily: "Nimbus Sans Narrow",
      fontSize: 128,
      minFontSize: 82,
      maxFontSize: 136,
      fontWeight: 900,
      lineHeight: 0.9,
      letterSpacingEm: -0.02,
      color: inkBlue,
      align: "left",
      uppercase: true,
      maxLines: 2,
    },
  }).node;

  // Plancha fantasma desplazada 4px (auténtico efecto Risograph)
  nodes.push({
    ...headBase,
    id: "riso_headline_misreg",
    role: "decoration",
    priority: 1,
    zIndex: 11,
    opacity: 0.42,
    rect: {
      x: headBase.rect.x + 5,
      y: headBase.rect.y + 4,
      w: headBase.rect.w,
      h: headBase.rect.h,
    },
    style: { ...headBase.style, color: inkCoral },
  });
  nodes.push(headBase);

  // Subtítulo sobre banda limpia
  nodes.push(
    fitTextNode({
      id: "riso_subhead",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left, y: safeZone.top + 324, w: innerW * 0.85, h: 48 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 21,
        minFontSize: 16,
        maxFontSize: 22,
        fontWeight: 600,
        lineHeight: 1.3,
        letterSpacingEm: -0.01,
        color: inkDeep,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Tabla brutalista inferior de fecha / lugar / entrada ($ + Bs.)
  const tableY = height - safeZone.bottom - 270;
  nodes.push({
    id: "riso_table_box",
    type: "shape",
    role: "menu_item",
    priority: 3,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: newsprint,
    stroke: inkBlue,
    strokeWidth: 3,
    rect: { x: safeZone.left, y: tableY, w: innerW, h: 196 },
  });

  // Divisor vertical interno
  const splitX = safeZone.left + Math.round(innerW * 0.62);
  nodes.push({
    id: "riso_table_vdiv",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 11,
    shape: "line",
    stroke: inkBlue,
    strokeWidth: 2.5,
    rect: { x: splitX, y: tableY, w: 0, h: 196 },
  });

  // Divisor horizontal izquierdo
  nodes.push({
    id: "riso_table_hdiv",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 11,
    shape: "line",
    stroke: inkBlue,
    strokeWidth: 2,
    rect: { x: safeZone.left, y: tableY + 98, w: splitX - safeZone.left, h: 2 },
  });

  nodes.push(
    fitTextNode({
      id: "riso_date_label",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: "FECHA & HORA",
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left + 24, y: tableY + 18, w: splitX - safeZone.left - 48, h: 20 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: ensureReadableForeground(inkCoral, newsprint, 55, 4.5).color,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "riso_date_val",
      type: "text",
      role: "body",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.dateLine,
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left + 24, y: tableY + 46, w: splitX - safeZone.left - 48, h: 36 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 31,
        minFontSize: 22,
        maxFontSize: 33,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.01,
        color: inkDeep,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "riso_venue_label",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: "LOCACIÓN",
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left + 24, y: tableY + 116, w: splitX - safeZone.left - 48, h: 20 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: ensureReadableForeground(inkCoral, newsprint, 55, 4.5).color,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "riso_venue_val",
      type: "text",
      role: "body",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.venueLine,
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left + 24, y: tableY + 144, w: splitX - safeZone.left - 48, h: 36 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 29,
        minFontSize: 20,
        maxFontSize: 31,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.01,
        color: inkDeep,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  // Bloque derecho de precio en tinta azul sólida
  const priceBoxW = safeZone.left + innerW - splitX;
  nodes.push({
    id: "riso_price_bg",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 11,
    locked: true,
    shape: "rect",
    fill: inkBlue,
    rect: { x: splitX, y: tableY, w: priceBoxW, h: 196 },
  });

  nodes.push(
    fitTextNode({
      id: "riso_price_kicker",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 13,
      locked: true,
      text: "COVER / ENTRADA",
      effectiveBgColor: inkBlue,
      rect: { x: splitX + 18, y: tableY + 26, w: priceBoxW - 36, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 11,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: inkYellow,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "riso_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 13,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: inkBlue,
      rect: { x: splitX + 18, y: tableY + 58, w: priceBoxW - 36, h: 82 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 80,
        minFontSize: 54,
        maxFontSize: 84,
        fontWeight: 900,
        lineHeight: 0.98,
        letterSpacingEm: -0.02,
        color: newsprint,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "riso_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 13,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: inkBlue,
      rect: { x: splitX + 18, y: tableY + 148, w: priceBoxW - 36, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: newsprint,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer
  const footY = height - safeZone.bottom - 38;
  nodes.push(
    fitTextNode({
      id: "riso_footer_left",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.54, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: inkDeep,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "riso_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: newsprint,
      rect: { x: safeZone.left + innerW * 0.56, y: footY, w: innerW * 0.44, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: inkBlue,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `riso_${params.brand.brandId}_${params.seed ?? 5}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "risograph_overprint_poster",
    format,
    polarity: "light",
    seed: params.seed ?? 5,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: newsprint,
      paperGrain: 0.045,
    },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.3.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 6. ART DECO NIGHTLIFE / COCKTAIL LOUNGE (Stepped Frame + Sunburst + Gold)
 * ============================================================================ */
export function buildArtDecoNightlifePoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  headline: string;
  subtitle: string;
  highlights: string[];
  priceUsd: number;
  priceLabel: string;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const emerald = "#09211d";
  const goldLight = "#f2d896";
  const goldMid = "#cfa24a";
  const ivory = "#f7f1e3";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const nodes: SceneNode[] = [];

  // Rayos Sunburst Art Deco radiando en la corona superior
  nodes.push({
    id: "deco_sunburst",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "path",
    fill: "none",
    stroke: goldMid,
    strokeWidth: 1.4,
    opacity: 0.36,
    rect: { x: 0, y: 0, w: width, h: 420 },
    pathData: buildSunburstRaysPath(width * 0.5, 340, 88, 300, 23, -172, -8),
  });

  // Doble marco arquitectónico escalonado Art Deco
  nodes.push({
    id: "deco_frame_outer",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "path",
    fill: "none",
    stroke: goldMid,
    strokeWidth: 2.2,
    rect: { x: 36, y: 36, w: width - 72, h: height - 72 },
    pathData: buildArtDecoSteppedFramePath(36, 36, width - 72, height - 72, 34),
  });
  nodes.push({
    id: "deco_frame_inner",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "path",
    fill: "none",
    stroke: goldLight,
    strokeWidth: 0.9,
    opacity: 0.65,
    rect: { x: 50, y: 50, w: width - 100, h: height - 100 },
    pathData: buildArtDecoSteppedFramePath(50, 50, width - 100, height - 100, 28),
  });

  // Emblema superior en diamante
  nodes.push({
    id: "deco_diamond_top",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "path",
    fill: goldLight,
    rect: { x: width * 0.5 - 14, y: safeZone.top + 10, w: 28, h: 28 },
    pathData: buildFourPointStarPath(width * 0.5, safeZone.top + 24, 14),
  });

  // Marca y kicker simétricos
  nodes.push(
    fitTextNode({
      id: "deco_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 40, y: safeZone.top + 58, w: innerW - 80, h: 30 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.34,
        color: goldLight,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "deco_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 60, y: safeZone.top + 104, w: innerW - 120, h: 24 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.28,
        color: ivory,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular monumental Art Deco (tall condensed uppercase + serif contrast)
  nodes.push(
    fitTextNode({
      id: "deco_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 20, y: safeZone.top + 258, w: innerW - 40, h: 215 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 112,
        minFontSize: 70,
        maxFontSize: 118,
        fontWeight: 700,
        lineHeight: 0.94,
        letterSpacingEm: 0.08,
        color: ivory,
        align: "center",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  // Subtítulo en Serif Italic dorado
  nodes.push(
    fitTextNode({
      id: "deco_subtitle",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subtitle,
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 70, y: safeZone.top + 486, w: innerW - 140, h: 46 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 27,
        minFontSize: 20,
        maxFontSize: 29,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.25,
        letterSpacingEm: 0.02,
        color: goldLight,
        align: "center",
        maxLines: 2,
      },
    }).node
  );

  // Separador simétrico con chevron / líneas doradas
  const sepY = safeZone.top + 566;
  nodes.push({
    id: "deco_sep_l",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "line",
    stroke: goldMid,
    strokeWidth: 1.2,
    rect: { x: safeZone.left + 90, y: sepY, w: innerW * 0.5 - 120, h: 1.2 },
  });
  nodes.push({
    id: "deco_sep_r",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "line",
    stroke: goldMid,
    strokeWidth: 1.2,
    rect: { x: width * 0.5 + 30, y: sepY, w: innerW * 0.5 - 120, h: 1.2 },
  });
  nodes.push({
    id: "deco_sep_star",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "path",
    fill: goldLight,
    rect: { x: width * 0.5 - 10, y: sepY - 10, w: 20, h: 20 },
    pathData: buildFourPointStarPath(width * 0.5, sepY, 10),
  });

  // Highlights centrados elegantes
  params.highlights.slice(0, 3).forEach((line, idx) => {
    nodes.push(
      fitTextNode({
        id: `deco_hl_${idx}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 12,
        locked: true,
        text: line.toUpperCase(),
        effectiveBgColor: emerald,
        rect: { x: safeZone.left + 60, y: sepY + 38 + idx * 46, w: innerW - 120, h: 32 },
        style: {
          fontFamily: "Nimbus Sans Narrow",
          fontSize: 23,
          minFontSize: 17,
          maxFontSize: 24,
          fontWeight: 600,
          lineHeight: 1.2,
          letterSpacingEm: 0.14,
          color: ivory,
          align: "center",
          uppercase: true,
          maxLines: 1,
        },
      }).node
    );
  });

  // Cartouche dorado de precio dual
  const boxW = 410;
  const boxH = 154;
  const boxX = (width - boxW) * 0.5;
  const boxY = height - safeZone.bottom - 310;
  nodes.push({
    id: "deco_price_cartouche",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 8,
    locked: true,
    shape: "path",
    fill: "#0f312b",
    stroke: goldLight,
    strokeWidth: 1.8,
    rect: { x: boxX, y: boxY, w: boxW, h: boxH },
    pathData: buildArtDecoSteppedFramePath(boxX, boxY, boxW, boxH, 16),
  });

  nodes.push(
    fitTextNode({
      id: "deco_price_label",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.priceLabel.toUpperCase(),
      effectiveBgColor: "#0f312b",
      rect: { x: boxX + 24, y: boxY + 20, w: boxW - 48, h: 22 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: goldLight,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "deco_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: "#0f312b",
      rect: { x: boxX + 24, y: boxY + 46, w: boxW - 48, h: 60 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 56,
        minFontSize: 40,
        maxFontSize: 60,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.02,
        color: ivory,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "deco_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: "#0f312b",
      rect: { x: boxX + 24, y: boxY + 110, w: boxW - 48, h: 24 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.08,
        color: goldLight,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer simétrico
  const footY = height - safeZone.bottom - 76;
  nodes.push(
    fitTextNode({
      id: "deco_footer_contact",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 20, y: footY, w: innerW - 40, h: 24 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.16,
        color: ivory,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "deco_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 40, y: footY + 34, w: innerW - 80, h: 22 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacingEm: 0.12,
        color: goldLight,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `artdeco_${params.brand.brandId}_${params.seed ?? 6}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "art_deco_nightlife_poster",
    format,
    polarity: "dark",
    seed: params.seed ?? 6,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: emerald,
      paperGrain: 0.03,
    },
    grid: { kind: "golden", columns: 1, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.3.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 7. BAUHAUS CONSTRUCTIVIST POSTER (Triada Primaria + Lowercase URW Gothic)
 * ============================================================================ */
export function buildBauhausConstructivistPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  headline: string; // estilo Herbert Bayer lowercase!
  subheadline: string;
  spineText: string; // texto vertical -90°
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  details: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const paper = "#f2ece0";
  const black = "#141414";
  const red = "#cc271d";
  const blue = "#1c4da6";
  const yellow = "#ebb724";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const nodes: SceneNode[] = [];

  // Composición constructivista superior derecha: Círculo Rojo + Cuadrado Azul + Triángulo Amarillo
  nodes.push({
    id: "bh_blue_square",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: blue,
    rect: { x: 560, y: 110, w: 320, h: 320 },
  });
  nodes.push({
    id: "bh_red_circle",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "circle",
    fill: red,
    mixBlendMode: "multiply",
    rect: { x: 380, y: 210, w: 350, h: 350 },
  });
  nodes.push({
    id: "bh_yellow_triangle",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "path",
    fill: yellow,
    mixBlendMode: "multiply",
    rect: { x: 540, y: 360, w: 340, h: 280 },
    pathData: "M 540 640 L 710 360 L 880 640 Z",
  });

  // Ejes estructurales negros fuertes (Bauhaus grid)
  nodes.push({
    id: "bh_axis_v",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "rect",
    fill: black,
    rect: { x: safeZone.left, y: safeZone.top, w: 12, h: height - safeZone.top - safeZone.bottom },
  });
  nodes.push({
    id: "bh_axis_h",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "rect",
    fill: black,
    rect: { x: safeZone.left, y: 690, w: innerW, h: 10 },
  });

  // Marca en minúsculas geométricas (homenaje a Herbert Bayer)
  const contentX = safeZone.left + 44;
  const contentW = innerW - 44;
  nodes.push(
    fitTextNode({
      id: "bh_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toLowerCase(),
      effectiveBgColor: paper,
      rect: { x: contentX, y: safeZone.top + 8, w: 340, h: 34 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 28,
        minFontSize: 20,
        maxFontSize: 30,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.04,
        color: black,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  // Espina vertical rotada -90° en el margen derecho
  nodes.push(
    fitTextNode({
      id: "bh_spine",
      type: "text",
      role: "kicker",
      priority: 3,
      zIndex: 10,
      locked: true,
      rotationDeg: -90,
      text: params.spineText.toUpperCase(),
      effectiveBgColor: paper,
      rect: { x: width - safeZone.right - 220, y: 310, w: 380, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.2,
        color: black,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular Bauhaus en bloque inferior (lowercase geométrico enorme)
  nodes.push(
    fitTextNode({
      id: "bh_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toLowerCase(),
      effectiveBgColor: paper,
      rect: { x: contentX, y: 728, w: contentW, h: 205 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 96,
        minFontSize: 64,
        maxFontSize: 104,
        fontWeight: 700,
        lineHeight: 0.94,
        letterSpacingEm: -0.03,
        color: black,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Subtítulo + bloque de precio asimétrico
  nodes.push(
    fitTextNode({
      id: "bh_subhead",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: paper,
      rect: { x: contentX, y: 954, w: contentW * 0.56, h: 80 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 25,
        fontWeight: 600,
        lineHeight: 1.32,
        letterSpacingEm: 0,
        color: black,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bh_details",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.details,
      effectiveBgColor: paper,
      rect: { x: contentX, y: 1054, w: contentW * 0.56, h: 52 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 13,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.35,
        letterSpacingEm: 0.02,
        color: "#333333",
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Bloque geométrico de precio en negro puro
  const pBoxW = 310;
  const pBoxH = 152;
  const pBoxX = width - safeZone.right - pBoxW;
  const pBoxY = 954;
  nodes.push({
    id: "bh_price_box",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: black,
    rect: { x: pBoxX, y: pBoxY, w: pBoxW, h: pBoxH },
  });
  nodes.push({
    id: "bh_price_stripe",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 11,
    shape: "rect",
    fill: yellow,
    rect: { x: pBoxX, y: pBoxY, w: pBoxW, h: 10 },
  });

  nodes.push(
    fitTextNode({
      id: "bh_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: black,
      rect: { x: pBoxX + 20, y: pBoxY + 26, w: pBoxW - 40, h: 74 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 70,
        minFontSize: 48,
        maxFontSize: 74,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: paper,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bh_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: black,
      rect: { x: pBoxX + 20, y: pBoxY + 108, w: pBoxW - 40, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: yellow,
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
      id: "bh_footer_left",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: paper,
      rect: { x: contentX, y: footY, w: contentW * 0.54, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: black,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bh_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: paper,
      rect: { x: contentX + contentW * 0.54, y: footY, w: contentW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: "#333333",
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `bauhaus_${params.brand.brandId}_${params.seed ?? 7}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "bauhaus_constructivist",
    format,
    polarity: "light",
    seed: params.seed ?? 7,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: paper,
      paperGrain: 0.034,
    },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.3.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 8. JAPANESE EDITORIAL "MA" — INSTAGRAM STORY 9:16 (1080×1920)
 * ============================================================================ */
export function buildJapaneseMaStory(params: {
  brand: BrandDNA;
  verticalTitle: string; // Espina arquitectónica vertical
  indexNumber: string; // ej. "04"
  headline: string;
  body: string;
  hankoText: string; // 2-3 letras dentro del sello rojo
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format: CanvasFormatId = "ig_story";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // top=210, bottom=250 (IG Story safe!)
  const innerW = width - safeZone.left - safeZone.right;

  const ricePaper = "#f4f0e7";
  const sumi = "#151515";
  const hankoRed = "#c42820";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const nodes: SceneNode[] = [];

  // Línea vertical arquitectónica que parte la Story asimétricamente (72% / 28%)
  const spineX = safeZone.left + Math.round(innerW * 0.72);
  nodes.push({
    id: "jp_spine_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "line",
    stroke: sumi,
    strokeWidth: 1.4,
    rect: { x: spineX, y: safeZone.top, w: 0, h: height - safeZone.top - safeZone.bottom },
  });

  // Gran disco rojo minimalista (Hinomaru / acento focal) en el cuadrante superior izquierdo con mucho Ma
  nodes.push({
    id: "jp_sun_disc",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "circle",
    fill: hankoRed,
    rect: { x: safeZone.left + 32, y: safeZone.top + 130, w: 280, h: 280 },
  });

  // Número de índice gigante que cruza el borde del disco (tensión editorial)
  nodes.push(
    fitTextNode({
      id: "jp_index_num",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      locked: true,
      text: params.indexNumber,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left, y: safeZone.top, w: 200, h: 90 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 82,
        minFontSize: 60,
        maxFontSize: 88,
        fontWeight: 300,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: sumi,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  // Espina vertical gigante rotada -90° a la derecha del eje
  nodes.push(
    fitTextNode({
      id: "jp_vertical_spine",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      rotationDeg: -90,
      text: params.verticalTitle.toUpperCase(),
      effectiveBgColor: ricePaper,
      rect: { x: spineX - 420, y: safeZone.top + 520, w: 1120, h: 120 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 108,
        minFontSize: 72,
        maxFontSize: 116,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.08,
        color: sumi,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Bloque editorial horizontal inferior izquierdo (perpendicular a la espina = fricción 90°)
  const leftW = spineX - safeZone.left - 44;
  const blockY = safeZone.top + 740;
  nodes.push(
    fitTextNode({
      id: "jp_brand_micro",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${params.brand.name}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left, y: blockY, w: leftW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.18,
        color: hankoRed,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "jp_headline_h",
      type: "text",
      role: "subheadline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left, y: blockY + 42, w: leftW, h: 170 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 64,
        minFontSize: 42,
        maxFontSize: 68,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.06,
        letterSpacingEm: -0.01,
        color: sumi,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "jp_body",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.body,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left, y: blockY + 236, w: leftW, h: 120 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 15,
        maxFontSize: 19,
        fontWeight: 400,
        lineHeight: 1.55,
        letterSpacingEm: 0,
        color: "#3a3834",
        align: "left",
        maxLines: 4,
      },
    }).node
  );

  // Sello cuadrado rojo Hanko + Precio dual minimalista
  const priceY = blockY + 408;
  nodes.push({
    id: "jp_hanko_box",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: hankoRed,
    rect: { x: safeZone.left, y: priceY, w: 84, h: 84 },
  });
  nodes.push(
    fitTextNode({
      id: "jp_hanko_text",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.hankoText.toUpperCase(),
      effectiveBgColor: hankoRed,
      rect: { x: safeZone.left + 8, y: priceY + 24, w: 68, h: 36 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 30,
        minFontSize: 22,
        maxFontSize: 32,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.08,
        color: ricePaper,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "jp_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left + 108, y: priceY - 4, w: leftW - 108, h: 56 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 54,
        minFontSize: 38,
        maxFontSize: 58,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.01,
        color: sumi,
        align: "left",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "jp_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${dual.bsText}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left + 108, y: priceY + 58, w: leftW - 108, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.01,
        color: "#4d4a44",
        align: "left",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer limpio dentro del safeZone inferior de IG Story (arriba de y=1670)
  const footY = height - safeZone.bottom - 44;
  nodes.push(
    fitTextNode({
      id: "jp_footer",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left, y: footY, w: leftW, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: sumi,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `jp_ma_${params.brand.brandId}_${params.seed ?? 8}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "japanese_ma_story",
    format,
    polarity: "light",
    seed: params.seed ?? 8,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: ricePaper,
      paperGrain: 0.038,
    },
    grid: { kind: "swiss_asymmetric", columns: 4, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.3.0",
      createdAt: new Date().toISOString(),
    },
  };
}
