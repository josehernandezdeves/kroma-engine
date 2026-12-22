/**
 * Kroma Prisma Engine (v1.4) — Expressive Studio Typography Archetypes
 * 1. Knockout Editorial Poster: fotografía viva DENTRO de letras monumentales + sello circular <textPath>
 * 2. Artisanal Curved Seal Poster: titular arqueado en curva <textPath> + medallón fotográfico circular + doble anillo tipográfico
 */

import { join } from "node:path";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { analyzePhotoSaliency, smartCropPhoto } from "../image/photoIntelligence.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/** Genera un path SVG circular para <textPath> centrado en (cx, cy) con radio r */
export function circleTextPath(cx: number, cy: number, r: number): string {
  return `M ${(cx - r).toFixed(1)},${cy.toFixed(1)} A ${r.toFixed(1)},${r.toFixed(1)} 0 1,1 ${(cx + r).toFixed(1)},${cy.toFixed(1)} A ${r.toFixed(1)},${r.toFixed(1)} 0 1,1 ${(cx - r).toFixed(1)},${cy.toFixed(1)}`;
}

/** Genera un arco superior elegante para titulares curvos (de izquierda a derecha por arriba) */
export function topArcTextPath(cx: number, cy: number, r: number): string {
  const x0 = cx - r;
  const x1 = cx + r;
  return `M ${x0.toFixed(1)},${cy.toFixed(1)} A ${r.toFixed(1)},${r.toFixed(1)} 0 0,1 ${x1.toFixed(1)},${cy.toFixed(1)}`;
}

/**
 * Arquetipo 1 (v1.4): Knockout Editorial Poster
 * Letras monumentales rellenas con fotografía real + sello circular <textPath> en esquina superior derecha.
 */
export function buildKnockoutEditorialPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  knockoutWordTop: string;    // ej. "FUEGO"
  knockoutWordBottom: string; // ej. "& SAL"
  sealText: string;           // ej. "★ PAMPATAR · MARGARITA · EDICIÓN 2026 ★"
  subtitle: string;
  schedule: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  photoPath: string;
  workDir: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const primLch = hexToOklch(brand.palette.primary);
  const paperBg = oklchToHex({ l: 0.968, c: 0.012, h: primLch.h });
  const ink = ensureReadableForeground("#141210", paperBg, 88).color;
  const muted = ensureReadableForeground("#5a534a", paperBg, 55).color;
  const accent = ensureReadableForeground(brand.palette.primary, paperBg, 58).color;

  // Smart crop de la foto que llenará las letras monumentales
  const sal = analyzePhotoSaliency(params.photoPath);
  const knockoutCrop = join(params.workDir, `${brand.brandId}_knockout_fill.jpg`);
  smartCropPhoto({
    sourcePath: params.photoPath,
    outPath: knockoutCrop,
    targetWidth: innerW,
    targetHeight: 620,
    focalPoint: sal.focalPoint,
  });

  const sealCx = width - safeZone.right - 98;
  const sealCy = safeZone.top + 96;
  const sealR = 76;

  const nodes: SceneNode[] = [
    // Cabecera izquierda editorial
    fitTextNode({
      id: "ko_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: safeZone.top + 14, w: innerW - 240, h: 32 },
      text: `${brand.name.toUpperCase()}  ·  EDICIÓN DE AUTOR`,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: accent,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "ko_issue",
      type: "text",
      role: "body",
      priority: 3,
      zIndex: 10,
      rect: { x: safeZone.left, y: safeZone.top + 54, w: innerW - 240, h: 30 },
      text: params.schedule,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: muted,
        align: "left",
        maxLines: 1,
      },
    }).node,

    // Sello circular vectorial con <textPath> en esquina superior derecha
    {
      id: "ko_seal_ring_outer",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 6,
      shape: "circle",
      rect: { x: sealCx - 92, y: sealCy - 92, w: 184, h: 184 },
      stroke: accent,
      strokeWidth: 1.5,
      opacity: 0.65,
    },
    {
      id: "ko_seal_ring_inner",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 6,
      shape: "circle",
      rect: { x: sealCx - 58, y: sealCy - 58, w: 116, h: 116 },
      stroke: accent,
      strokeWidth: 1,
      opacity: 0.45,
    },
    {
      id: "ko_seal_curved_text",
      type: "text",
      role: "decoration",
      priority: 3,
      zIndex: 10,
      rect: { x: sealCx - 92, y: sealCy - 92, w: 184, h: 184 },
      text: params.sealText.toUpperCase(),
      curvedArc: {
        cx: sealCx,
        cy: sealCy,
        r: sealR,
        centerAngleDeg: -90,
        stepDeg: 360 / Math.max(12, params.sealText.length),
      },
      effectiveBgColor: paperBg,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 13,
        minFontSize: 12,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.14,
        color: ink,
        align: "center",
        maxLines: 1,
      },
    },
    fitTextNode({
      id: "ko_seal_center",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 11,
      rect: { x: sealCx - 44, y: sealCy - 22, w: 88, h: 44 },
      text: dual.usdText,
      effectiveBgColor: paperBg,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 34,
        minFontSize: 24,
        maxFontSize: 38,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: accent,
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Regla superior sobre las letras Knockout
    {
      id: "ko_top_rule",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      rect: { x: safeZone.left, y: 298, w: innerW, h: 2 },
      fill: ink,
      opacity: 0.85,
    },

    // LETRAS MONUMENTALES CON FOTOGRAFÍA ADENTRO (KNOCKOUT TEXT)
    {
      id: "ko_word_top",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      rect: { x: safeZone.left, y: 316, w: innerW, h: 242 },
      text: params.knockoutWordTop.toUpperCase(),
      knockoutImageSrc: knockoutCrop,
      effectiveBgColor: paperBg,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 238,
        minFontSize: 160,
        maxFontSize: 250,
        fontWeight: 900,
        lineHeight: 0.94,
        letterSpacingEm: -0.04,
        color: ink,
        align: "center",
        maxLines: 1,
      },
    },
    {
      id: "ko_word_bottom",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      rect: { x: safeZone.left, y: 584, w: innerW, h: 242 },
      text: params.knockoutWordBottom.toUpperCase(),
      knockoutImageSrc: knockoutCrop,
      effectiveBgColor: paperBg,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 238,
        minFontSize: 160,
        maxFontSize: 250,
        fontWeight: 900,
        lineHeight: 0.94,
        letterSpacingEm: -0.04,
        color: ink,
        align: "center",
        maxLines: 1,
      },
    },

    // Regla inferior debajo de las letras Knockout
    {
      id: "ko_bot_rule",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      rect: { x: safeZone.left, y: 868, w: innerW, h: 2 },
      fill: ink,
      opacity: 0.85,
    },

    // Subtítulo editorial izquierda + Bloque de precio dual derecha
    fitTextNode({
      id: "ko_subtitle",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: 908, w: Math.round(innerW * 0.62), h: 150 },
      text: params.subtitle,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 38,
        minFontSize: 26,
        maxFontSize: 42,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.18,
        letterSpacingEm: -0.01,
        color: ink,
        align: "left",
        maxLines: 3,
      },
    }).node,

    fitTextNode({
      id: "ko_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left + Math.round(innerW * 0.66), y: 908, w: Math.round(innerW * 0.34), h: 80 },
      text: dual.usdText,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 72,
        minFontSize: 48,
        maxFontSize: 78,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: accent,
        align: "right",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "ko_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left + Math.round(innerW * 0.66), y: 996, w: Math.round(innerW * 0.34), h: 36 },
      text: dual.bsText,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: muted,
        align: "right",
        maxLines: 1,
      },
    }).node,

    // Pie + Sello BCV
    fitTextNode({
      id: "ko_footer",
      type: "text",
      role: "footer",
      priority: 3,
      zIndex: 10,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 36, w: Math.round(innerW * 0.52), h: 30 },
      text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.city ?? ""}`.trim(),
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: ink,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "ko_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left + Math.round(innerW * 0.54), y: height - safeZone.bottom - 36, w: Math.round(innerW * 0.46), h: 30 },
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 17,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: muted,
        align: "right",
        maxLines: 1,
      },
    }).node,
  ];

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_knockout_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "expressive_knockout_editorial",
    format,
    polarity: "light",
    seed: 1401,
    artboard: {
      width,
      height,
      backgroundColor: paperBg,
      paperGrain: 0.055,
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
 * Arquetipo 2 (v1.4): Artisanal Curved Seal Poster
 * Titular arqueado sobre curva superior + medallón fotográfico circular + tipografía editorial.
 */
export function buildCurvedSealArtisanalPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  archedTitle: string;  // ej. "TOSTADORES DE ESPECIALIDAD"
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  photoPath: string;
  workDir: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const primLch = hexToOklch(brand.palette.primary);
  const darkBg = oklchToHex({ l: 0.145, c: Math.min(0.03, primLch.c * 0.35), h: primLch.h });
  const cream = ensureReadableForeground("#faf6ee", darkBg, 85).color;
  const muted = ensureReadableForeground("#cfc6b8", darkBg, 55).color;
  const gold = ensureReadableForeground(brand.palette.secondary, darkBg, 62).color;

  const cx = Math.round(width / 2);
  const medCy = 520;
  const medR = 260;

  const sal = analyzePhotoSaliency(params.photoPath);
  const cropPath = join(params.workDir, `${brand.brandId}_medallion.jpg`);
  smartCropPhoto({
    sourcePath: params.photoPath,
    outPath: cropPath,
    targetWidth: medR * 2,
    targetHeight: medR * 2,
    focalPoint: sal.focalPoint,
    harmonizeHex: brand.palette.primary,
    harmonizeStrength: 0.05,
  });

  const nodes: SceneNode[] = [
    // Marco fino interior
    {
      id: "cs_frame",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 1,
      shape: "rect",
      rect: { x: 38, y: 38, w: width - 76, h: height - 76 },
      stroke: gold,
      strokeWidth: 1.4,
      opacity: 0.45,
    },
    // Anillo dorado alrededor del medallón
    {
      id: "cs_med_ring",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 6,
      shape: "circle",
      rect: { x: cx - (medR + 18), y: medCy - (medR + 18), w: (medR + 18) * 2, h: (medR + 18) * 2 },
      stroke: gold,
      strokeWidth: 1.6,
      opacity: 0.7,
    },
    // Fotografía recortada en círculo perfecto
    {
      id: "cs_med_photo",
      type: "image",
      role: "product_photo",
      priority: 2,
      zIndex: 4,
      assetId: "cs_med_photo",
      src: cropPath,
      fit: "cover",
      focalPoint: sal.focalPoint,
      radius: medR,
      rect: { x: cx - medR, y: medCy - medR, w: medR * 2, h: medR * 2 },
    },
    // TEXTO CURVO ARQUEADO SOBRE EL MEDALLÓN (trigonometría exacta por glifo)
    {
      id: "cs_arched_title",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      rect: { x: cx - 340, y: medCy - 340, w: 680, h: 120 },
      text: params.archedTitle.toUpperCase(),
      curvedArc: {
        cx,
        cy: medCy,
        r: medR + 46,
        centerAngleDeg: -90,
        stepDeg: 4.9,
      },
      effectiveBgColor: darkBg,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 24,
        minFontSize: 20,
        maxFontSize: 28,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.18,
        color: gold,
        align: "center",
        maxLines: 1,
      },
    },

    // Marca arriba centrada
    fitTextNode({
      id: "cs_brand",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: safeZone.top + 8, w: innerW, h: 36 },
      text: brand.name.toUpperCase(),
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 28,
        minFontSize: 20,
        maxFontSize: 32,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.22,
        color: cream,
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Titular debajo del medallón
    fitTextNode({
      id: "cs_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left, y: 842, w: innerW, h: 112 },
      text: params.headline,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 74,
        minFontSize: 48,
        maxFontSize: 82,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.06,
        letterSpacingEm: -0.02,
        color: cream,
        align: "center",
        maxLines: 2,
      },
    }).node,

    fitTextNode({
      id: "cs_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left + 60, y: 974, w: innerW - 120, h: 66 },
      text: params.subheadline,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 400,
        lineHeight: 1.35,
        letterSpacingEm: 0.01,
        color: muted,
        align: "center",
        maxLines: 2,
      },
    }).node,

    // Precio dual centrado
    fitTextNode({
      id: "cs_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left, y: 1064, w: innerW, h: 68 },
      text: `${dual.usdText}  ·  ${dual.bsText}`,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 44,
        minFontSize: 30,
        maxFontSize: 48,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: gold,
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Pie + BCV
    fitTextNode({
      id: "cs_footer",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 38, w: innerW, h: 30 },
      text: `${brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.05,
        color: muted,
        align: "center",
        maxLines: 1,
      },
    }).node,
  ];

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_curved_seal_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "expressive_curved_seal_poster",
    format,
    polarity: "dark",
    seed: 1402,
    artboard: {
      width,
      height,
      backgroundColor: darkBg,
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
