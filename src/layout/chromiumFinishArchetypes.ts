/**
 * Kroma Prisma Engine (v1.7) — Physical Print Finishes & Optical Glassmorphism Archetypes
 * Diseñados para el backend híbrido Chromium/Playwright:
 *  1. Gold Foil Stamping Luxury Poster (oro metálico especular sobre cartulina oscura mate)
 *  2. Editorial Glassmorphism Poster (panel de vidrio esmerilado `backdrop-filter: blur(24px)` sobre fotografía)
 *  3. Letterpress Cotton Paper Menu (tipografía grabada en relieve hundido + foil cobre)
 */

import { join } from "node:path";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, MenuItemData, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { analyzePhotoSaliency, smartCropPhoto } from "../image/photoIntelligence.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/**
 * Arquetipo 1 (v1.7): Gold Foil Stamping Luxury Invitation / Gala Poster
 */
export function buildGoldFoilLuxuryPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  headline: string;
  subtitle: string;
  dateLine: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  // Cartulina oscura profunda (esmeralda/obsidiana mate con grano táctil)
  const cardBg = "#0c1412";
  const mutedCream = "#c8c2b4";

  const nodes: SceneNode[] = [
    // Viñeta de luz de estudio suave sobre cartulina mate
    {
      id: "foil_vignette",
      type: "shape",
      role: "background",
      priority: 1,
      zIndex: 1,
      shape: "rect",
      rect: { x: 0, y: 0, w: width, h: height },
      gradient: {
        kind: "radial",
        stops: [
          { offset: 0, color: "#192622", opacity: 0.72 },
          { offset: 1, color: "#090f0d", opacity: 1 },
        ],
      },
    },
    // Doble marco metálico dorado (foil_gold)
    {
      id: "foil_frame_outer",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "rect",
      rect: { x: 42, y: 42, w: width - 84, h: height - 84 },
      stroke: "#d8b45c",
      strokeWidth: 2,
      physicalFinish: "foil_gold",
    },
    {
      id: "foil_frame_inner",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "rect",
      rect: { x: 54, y: 54, w: width - 108, h: height - 108 },
      stroke: "#d8b45c",
      strokeWidth: 1,
      opacity: 0.55,
    },

    // Marca superior en Foil Dorado
    fitTextNode({
      id: "foil_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: 126, w: innerW, h: 36 },
      text: brand.name.toUpperCase(),
      physicalFinish: "foil_gold",
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 30,
        minFontSize: 22,
        maxFontSize: 34,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: "#e6c675",
        align: "center",
        maxLines: 1,
      },
    }).node,

    fitTextNode({
      id: "foil_kicker",
      type: "text",
      role: "badge",
      priority: 3,
      zIndex: 10,
      rect: { x: safeZone.left, y: 178, w: innerW, h: 28 },
      text: params.kicker.toUpperCase(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.28,
        color: mutedCream,
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Titular monumental en Foil Dorado Metálico Real
    fitTextNode({
      id: "foil_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left + 20, y: 320, w: innerW - 40, h: 280 },
      text: params.headline,
      physicalFinish: "foil_gold",
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 108,
        minFontSize: 64,
        maxFontSize: 118,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.06,
        letterSpacingEm: -0.015,
        color: "#f0d589",
        align: "center",
        maxLines: 3,
      },
    }).node,

    // Divisor ornamental fino
    {
      id: "foil_divider",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      rect: { x: Math.round(width / 2 - 140), y: 636, w: 280, h: 1.5 },
      fill: "#d8b45c",
      opacity: 0.7,
    },

    fitTextNode({
      id: "foil_subtitle",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left + 60, y: 676, w: innerW - 120, h: 96 },
      text: params.subtitle,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 25,
        minFontSize: 18,
        maxFontSize: 28,
        fontWeight: 400,
        lineHeight: 1.45,
        letterSpacingEm: 0.02,
        color: "#e6e0d4",
        align: "center",
        maxLines: 3,
      },
    }).node,

    fitTextNode({
      id: "foil_date",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: 800, w: innerW, h: 36 },
      text: params.dateLine.toUpperCase(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 19,
        minFontSize: 15,
        maxFontSize: 21,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.18,
        color: "#e6c675",
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Precio dual en Foil Dorado
    fitTextNode({
      id: "foil_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left, y: 904, w: innerW, h: 92 },
      text: dual.usdText,
      physicalFinish: "foil_gold",
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 84,
        minFontSize: 54,
        maxFontSize: 92,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: "#f0d589",
        align: "center",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "foil_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: 1004, w: innerW, h: 34 },
      text: dual.bsText,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.08,
        color: mutedCream,
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Pie + Sello BCV
    fitTextNode({
      id: "foil_footer",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 48, w: innerW, h: 30 },
      text: `${brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 500,
        lineHeight: 1.1,
        letterSpacingEm: 0.06,
        color: mutedCream,
        align: "center",
        maxLines: 1,
      },
    }).node,
  ];

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_gold_foil_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "chromium_gold_foil_luxury",
    format,
    polarity: "dark",
    seed: 1701,
    artboard: {
      width,
      height,
      backgroundColor: cardBg,
      paperGrain: 0.09,
      safeZone,
      grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
    },
    nodes,
    metadata: {
      createdAt: new Date().toISOString(),
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    },
  };
}

/**
 * Arquetipo 2 (v1.7): Editorial Glassmorphism Poster (backdrop-filter real en Chromium)
 */
export function buildEditorialGlassmorphismPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  rawPhotoPath: string;
  workDir: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const sal = analyzePhotoSaliency(params.rawPhotoPath);
  const cropPath = join(params.workDir, `${brand.brandId}_glass_bg.jpg`);
  smartCropPhoto({
    sourcePath: params.rawPhotoPath,
    outPath: cropPath,
    targetWidth: width,
    targetHeight: height,
    focalPoint: sal.focalPoint,
  });

  const glassX = safeZone.left;
  const glassY = 748;
  const glassW = innerW;
  const glassH = 446;

  const nodes: SceneNode[] = [
    // Fotografía full-bleed nítida
    {
      id: "glass_photo",
      type: "image",
      role: "product_photo",
      priority: 1,
      zIndex: 1,
      locked: true,
      assetId: "glass_photo",
      src: cropPath,
      fit: "cover",
      focalPoint: sal.focalPoint,
      rect: { x: 0, y: 0, w: width, h: height },
    },
    // Scrim superior suave para cabecera
    {
      id: "glass_top_scrim",
      type: "shape",
      role: "scrim",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: 0, y: 0, w: width, h: 220 },
      gradient: {
        kind: "linear",
        angleDeg: 180,
        stops: [
          { offset: 0, color: "#0c0a09", opacity: 0.72 },
          { offset: 1, color: "#0c0a09", opacity: 0 },
        ],
      },
    },
    // Cabecera superior
    fitTextNode({
      id: "glass_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: safeZone.top, w: Math.round(innerW * 0.56), h: 34 },
      text: brand.name.toUpperCase(),
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 28,
        minFontSize: 20,
        maxFontSize: 32,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: "#faf9f5",
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "glass_kicker",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left + Math.round(innerW * 0.58), y: safeZone.top + 4, w: Math.round(innerW * 0.42), h: 28 },
      text: params.kicker.toUpperCase(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: "#f4e5c2",
        align: "right",
        maxLines: 1,
      },
    }).node,

    // PANEL DE VIDRIO ESMERILADO REAL (`backdrop-filter: blur(26px)`)
    {
      id: "glass_panel",
      type: "shape",
      role: "decoration",
      priority: 2,
      zIndex: 6,
      shape: "rect",
      rect: { x: glassX, y: glassY, w: glassW, h: glassH },
      fill: "rgba(18, 15, 13, 0.48)",
      stroke: "rgba(255, 255, 255, 0.28)",
      strokeWidth: 1.5,
      radius: 22,
      backdropBlurPx: 26,
    },

    fitTextNode({
      id: "glass_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      effectiveBgColor: "#14110f",
      rect: { x: glassX + 44, y: glassY + 42, w: glassW - 88, h: 160 },
      text: params.headline,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 66,
        minFontSize: 42,
        maxFontSize: 74,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.06,
        letterSpacingEm: -0.02,
        color: "#faf9f5",
        align: "left",
        maxLines: 2,
      },
    }).node,

    fitTextNode({
      id: "glass_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 10,
      effectiveBgColor: "#14110f",
      rect: { x: glassX + 44, y: glassY + 216, w: Math.round((glassW - 88) * 0.62), h: 112 },
      text: params.subheadline,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 25,
        fontWeight: 400,
        lineHeight: 1.4,
        letterSpacingEm: 0.01,
        color: "#e6e0d6",
        align: "left",
        maxLines: 3,
      },
    }).node,

    fitTextNode({
      id: "glass_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      effectiveBgColor: "#14110f",
      rect: { x: glassX + 44 + Math.round((glassW - 88) * 0.64), y: glassY + 212, w: Math.round((glassW - 88) * 0.36), h: 74 },
      text: dual.usdText,
      physicalFinish: "foil_gold",
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 68,
        minFontSize: 44,
        maxFontSize: 74,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: "#f0d589",
        align: "right",
        maxLines: 1,
      },
    }).node,

    fitTextNode({
      id: "glass_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 10,
      effectiveBgColor: "#14110f",
      rect: { x: glassX + 44 + Math.round((glassW - 88) * 0.64), y: glassY + 292, w: Math.round((glassW - 88) * 0.36), h: 32 },
      text: dual.bsText,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 21,
        minFontSize: 16,
        maxFontSize: 23,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: "#faf9f5",
        align: "right",
        maxLines: 1,
      },
    }).node,

    // Pie dentro del vidrio
    {
      id: "glass_inner_rule",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 8,
      shape: "line",
      rect: { x: glassX + 44, y: glassY + glassH - 72, w: glassW - 88, h: 1 },
      fill: "rgba(255,255,255,0.22)",
    },
    fitTextNode({
      id: "glass_footer",
      type: "text",
      role: "footer",
      priority: 3,
      zIndex: 10,
      effectiveBgColor: "#14110f",
      rect: { x: glassX + 44, y: glassY + glassH - 54, w: Math.round((glassW - 88) * 0.5), h: 28 },
      text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.city ?? ""}`.trim(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: "#faf9f5",
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "glass_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 10,
      effectiveBgColor: "#14110f",
      rect: { x: glassX + 44 + Math.round((glassW - 88) * 0.52), y: glassY + glassH - 54, w: Math.round((glassW - 88) * 0.48), h: 28 },
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 17,
        fontWeight: 500,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: "#d6cfc4",
        align: "right",
        maxLines: 1,
      },
    }).node,
  ];

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_glass_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "chromium_editorial_glassmorphism",
    format,
    polarity: "dark",
    seed: 1702,
    artboard: {
      width,
      height,
      backgroundColor: "#120f0d",
      safeZone,
      grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
    },
    nodes,
    metadata: {
      createdAt: new Date().toISOString(),
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    },
  };
}

/**
 * Arquetipo 3 (v1.7): Letterpress Cotton Paper Menu (Relieve hundido + Foil Cobre)
 */
export function buildLetterpressCottonMenu(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  title: string;
  subtitle: string;
  items: MenuItemData[];
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;

  const cottonBg = "#f2ece1";
  const debossInk = ensureReadableForeground("#2a241e", cottonBg, 80).color;
  const mutedInk = ensureReadableForeground("#665c50", cottonBg, 52).color;
  const copperAccent = ensureReadableForeground(
    oklchToHex({ l: 0.45, c: 0.11, h: hexToOklch(brand.palette.primary).h }),
    cottonBg,
    55
  ).color;

  const nodes: SceneNode[] = [
    // Marco grabado en seco (blind deboss border)
    {
      id: "lp_frame",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: 44, y: 44, w: width - 88, h: height - 88 },
      stroke: "#d3c7b4",
      strokeWidth: 2,
    },
    fitTextNode({
      id: "lp_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: 92, w: innerW, h: 30 },
      text: `${brand.name.toUpperCase()}  ·  LETTERPRESS EDITION`,
      physicalFinish: "foil_copper",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: copperAccent,
        align: "center",
        maxLines: 1,
      },
    }).node,

    fitTextNode({
      id: "lp_title",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left, y: 140, w: innerW, h: 106 },
      text: params.title,
      physicalFinish: "letterpress",
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 82,
        minFontSize: 50,
        maxFontSize: 90,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.05,
        letterSpacingEm: -0.02,
        color: debossInk,
        align: "center",
        maxLines: 1,
      },
    }).node,

    fitTextNode({
      id: "lp_subtitle",
      type: "text",
      role: "subheadline",
      priority: 3,
      zIndex: 10,
      rect: { x: safeZone.left + 60, y: 256, w: innerW - 120, h: 34 },
      text: params.subtitle,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 400,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: mutedInk,
        align: "center",
        maxLines: 1,
      },
    }).node,

    {
      id: "lp_rule_top",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 4,
      shape: "line",
      rect: { x: safeZone.left + 40, y: 318, w: innerW - 80, h: 1.5 },
      fill: "#c5b7a2",
    },
  ];

  let y = 368;
  const step = 152;
  for (let i = 0; i < Math.min(5, params.items.length); i++) {
    const it = params.items[i]!;
    const dual = formatDualPrice(it.priceUsd, params.bcvRate, "exact_2dec");
    const rowX = safeZone.left + 40;
    const rowW = innerW - 80;

    nodes.push(
      fitTextNode({
        id: `lp_name_${i + 1}`,
        type: "text",
        role: "menu_item",
        priority: 4,
        zIndex: 10,
        rect: { x: rowX, y, w: Math.round(rowW * 0.68), h: 42 },
        text: it.name,
        physicalFinish: "letterpress",
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 34,
          minFontSize: 24,
          maxFontSize: 38,
          fontWeight: 700,
          lineHeight: 1.15,
          letterSpacingEm: -0.01,
          color: debossInk,
          align: "left",
          maxLines: 1,
        },
      }).node
    );
    nodes.push(
      fitTextNode({
        id: `lp_price_usd_${i + 1}`,
        type: "text",
        role: "price_primary",
        priority: 5,
        zIndex: 10,
        rect: { x: rowX + Math.round(rowW * 0.7), y, w: Math.round(rowW * 0.3), h: 42 },
        text: dual.usdText,
        physicalFinish: "foil_copper",
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 36,
          minFontSize: 26,
          maxFontSize: 40,
          fontWeight: 800,
          lineHeight: 1.1,
          letterSpacingEm: -0.01,
          color: copperAccent,
          align: "right",
          maxLines: 1,
        },
      }).node
    );
    if (it.description) {
      nodes.push(
        fitTextNode({
          id: `lp_desc_${i + 1}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 10,
          rect: { x: rowX, y: y + 48, w: Math.round(rowW * 0.68), h: 52 },
          text: it.description,
          style: {
            fontFamily: "Noto Sans",
            fontSize: 19,
            minFontSize: 15,
            maxFontSize: 21,
            fontWeight: 400,
            lineHeight: 1.35,
            letterSpacingEm: 0,
            color: mutedInk,
            align: "left",
            maxLines: 2,
          },
        }).node
      );
    }
    nodes.push(
      fitTextNode({
        id: `lp_price_bs_${i + 1}`,
        type: "text",
        role: "price_secondary",
        priority: 4,
        zIndex: 10,
        rect: { x: rowX + Math.round(rowW * 0.7), y: y + 48, w: Math.round(rowW * 0.3), h: 28 },
        text: dual.bsText,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 17,
          minFontSize: 13,
          maxFontSize: 19,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.02,
          color: mutedInk,
          align: "right",
          maxLines: 1,
        },
      }).node
    );

    y += step;
  }

  nodes.push(
    fitTextNode({
      id: "lp_footer",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 44, w: innerW, h: 30 },
      text: `${brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.04,
        color: mutedInk,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_letterpress_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "chromium_letterpress_cotton_menu",
    format,
    polarity: "light",
    seed: 1703,
    artboard: {
      width,
      height,
      backgroundColor: cottonBg,
      paperGrain: 0.11,
      safeZone,
      grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
    },
    nodes,
    metadata: {
      createdAt: new Date().toISOString(),
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    },
  };
}
