/**
 * Kroma Prisma Engine (v1.6) — Depth & Cutout Studio Archetypes
 * 1. Text-Behind-Subject Depth Poster (Estilo Nike / Revista Editorial):
 *    Fondo ciclorama -> Tipografía monumental 900 -> Sombra proyectada sobre letras -> Producto recortado -> Precio BCV
 * 2. 3D Pop-Out E-Commerce Card Poster:
 *    Tarjeta arquitectónica enmarcada + producto recortado rompiendo el borde superior/lateral + sombra de contacto
 */

import { join } from "node:path";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { extractProductCutout, type CutoutResult } from "../image/cutoutEngine.ts";
import {
  applyStudioRelighting,
  getLightVectors,
  type StudioLightingConfig,
} from "../image/relightingEngine.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

export interface CutoutPosterResult {
  scene: SceneGraph;
  cutout: CutoutResult;
}

/**
 * Arquetipo 1 (v1.6): Text-Behind-Subject Depth Poster
 * Intercala tipografía monumental DETRÁS del sujeto recortado con sombra física proyectada sobre las letras.
 */
export function buildTextBehindSubjectPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  giantWordTop: string;    // ej. "FREE" o "STUDIO"
  giantWordBottom: string; // ej. "RUN" o "LIGHT"
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  rawPhotoPath: string;
  cutoutTolerance?: number;
  /** Rotación sutil opcional del producto (ej. -8° para zapatillas deportivas) */
  subjectRotationDeg?: number;
  /** Iluminación de estudio direccional configurable y color de luz (v1.9) */
  studioLighting?: StudioLightingConfig;
  /** Polaridad del ciclorama de estudio ("light" o "dark" para luces de color dramáticas) */
  studioPolarity?: "light" | "dark";
  workDir: string;
}): CutoutPosterResult {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  // 1. Extraer recorte real + sombra proyectada física
  const cutout = extractProductCutout({
    sourcePath: params.rawPhotoPath,
    outCutoutPngPath: join(params.workDir, `${brand.brandId}_tbs_cutout.png`),
    outShadowPngPath: join(params.workDir, `${brand.brandId}_tbs_shadow.png`),
    tolerance: params.cutoutTolerance ?? 42,
    shadowBlur: 24,
    shadowOpacity: 0.44,
  });

  // 1.5 Si se especificó iluminación direccional de estudio (v1.9), re-iluminar el sujeto recortado
  let subjectSrc = cutout.cutoutPngPath;
  let shadowDx = 18;
  let shadowDy = 26;
  if (params.studioLighting) {
    const relitPath = join(
      params.workDir,
      `${brand.brandId}_tbs_relit_${params.studioLighting.direction}_${params.studioLighting.lightHex.replace("#", "")}.png`
    );
    subjectSrc = applyStudioRelighting({
      cutoutPngPath: cutout.cutoutPngPath,
      outRelitPngPath: relitPath,
      lighting: params.studioLighting,
    });
    const lv = getLightVectors(params.studioLighting.direction);
    shadowDx = lv.shadowDx;
    shadowDy = lv.shadowDy;
  }

  // Paleta ciclorama de estudio derivada de la marca (soporta estudio claro y oscuro dramático)
  const isDarkStudio = params.studioPolarity === "dark";
  const primLch = hexToOklch(params.studioLighting?.lightHex ?? brand.palette.primary);
  const bgBase = isDarkStudio
    ? oklchToHex({ l: 0.13, c: 0.018, h: primLch.h })
    : oklchToHex({ l: 0.945, c: 0.016, h: primLch.h });
  const bgCenter = isDarkStudio
    ? oklchToHex({ l: 0.24, c: 0.06, h: primLch.h })
    : oklchToHex({ l: 0.985, c: 0.008, h: primLch.h });
  const ink = ensureReadableForeground(isDarkStudio ? "#faf9f5" : "#141210", bgBase, 85).color;
  const muted = ensureReadableForeground(isDarkStudio ? "#cfc8be" : "#5a534a", bgBase, 55).color;
  const giantColor = ensureReadableForeground(
    params.studioLighting?.lightHex ?? brand.palette.primary,
    bgBase,
    56
  ).color;
  const badgeBg = isDarkStudio
    ? oklchToHex({ l: Math.min(0.42, Math.max(0.28, primLch.l)), c: Math.min(0.15, primLch.c), h: primLch.h })
    : oklchToHex({ l: 0.16, c: Math.min(0.03, primLch.c * 0.35), h: primLch.h });
  const badgeFg = ensureReadableForeground("#faf9f5", badgeBg, 80).color;

  // Dimensionar producto manteniendo proporción exacta dentro del centro del lienzo
  // (regla editorial: dejar >= 65% de las letras gigantes visibles detrás del sujeto)
  const maxSubW = Math.round(width * 0.66);
  const maxSubH = Math.round(height * 0.52);
  let subW = maxSubW;
  let subH = Math.round(subW / cutout.aspectRatio);
  if (subH > maxSubH) {
    subH = maxSubH;
    subW = Math.round(subH * cutout.aspectRatio);
  }
  const subX = Math.round((width - subW) / 2);
  const subY = Math.round(height * 0.44 - subH / 2);

  // Sombra proyectada con el padding del blur y desplazamiento opuesto a la fuente de luz
  const shPadRatio = 0.12;
  const shW = Math.round(subW * (1 + shPadRatio * 2));
  const shH = Math.round(subH * (1 + shPadRatio * 2));
  const shX = subX - Math.round(subW * shPadRatio) + shadowDx;
  const shY = subY - Math.round(subH * shPadRatio) + shadowDy;

  const nodes: SceneNode[] = [
    // Capa 1: Fondo ciclorama de estudio con luz radial suave
    {
      id: "tbs_studio_backdrop",
      type: "shape",
      role: "background",
      priority: 1,
      zIndex: 1,
      shape: "rect",
      rect: { x: 0, y: 0, w: width, h: height },
      gradient: {
        kind: "radial",
        stops: [
          { offset: 0, color: bgCenter, opacity: 1 },
          { offset: 1, color: bgBase, opacity: 1 },
        ],
      },
    },

    // Capa 2: Cabecera editorial (Marca + Kicker)
    fitTextNode({
      id: "tbs_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left, y: safeZone.top, w: Math.round(innerW * 0.55), h: 32 },
      text: brand.name.toUpperCase(),
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: ink,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "tbs_kicker",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left + Math.round(innerW * 0.58), y: safeZone.top + 2, w: Math.round(innerW * 0.42), h: 28 },
      text: params.kicker.toUpperCase(),
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.18,
        color: giantColor,
        align: "right",
        maxLines: 1,
      },
    }).node,

    // Capa 3 (DETRÁS DEL SUJETO): Tipografía monumental ultra-bold (zIndex = 4)
    {
      id: "tbs_giant_top",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 4,
      rect: { x: safeZone.left, y: 218, w: innerW, h: 250 },
      text: params.giantWordTop.toUpperCase(),
      effectiveBgColor: bgBase,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 236,
        minFontSize: 150,
        maxFontSize: 250,
        fontWeight: 900,
        lineHeight: 0.92,
        letterSpacingEm: -0.04,
        color: giantColor,
        align: "center",
        maxLines: 1,
      },
    },
    {
      id: "tbs_giant_bottom",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 4,
      rect: { x: safeZone.left, y: 492, w: innerW, h: 250 },
      text: params.giantWordBottom.toUpperCase(),
      effectiveBgColor: bgBase,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 236,
        minFontSize: 150,
        maxFontSize: 250,
        fontWeight: 900,
        lineHeight: 0.92,
        letterSpacingEm: -0.04,
        color: ink,
        align: "center",
        maxLines: 1,
      },
    },

    // Capa 4 (ENTRE LETRAS Y PRODUCTO): Sombra física proyectada sobre las letras (zIndex = 6)
    {
      id: "tbs_cast_shadow",
      type: "image",
      role: "product_photo",
      priority: 1,
      zIndex: 6,
      assetId: "tbs_cast_shadow",
      src: cutout.shadowPngPath,
      fit: "contain",
      focalPoint: { x: 0.5, y: 0.5 },
      rotationDeg: params.subjectRotationDeg ?? 0,
      rect: { x: shX, y: shY, w: shW, h: shH },
    },

    // Capa 5 (PRIMER PLANO): Producto recortado (y re-iluminado si aplica) nítido delante de las letras (zIndex = 8)
    {
      id: "tbs_subject_cutout",
      type: "image",
      role: "product_photo",
      priority: 5,
      zIndex: 8,
      assetId: "tbs_subject_cutout",
      src: subjectSrc,
      fit: "contain",
      focalPoint: { x: 0.5, y: 0.5 },
      cutoutApplied: true,
      rotationDeg: params.subjectRotationDeg ?? 0,
      rect: { x: subX, y: subY, w: subW, h: subH },
    },

    // Sombra de contacto en el suelo bajo el producto (zIndex = 5)
    {
      id: "tbs_contact_shadow",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "circle",
      rect: {
        x: Math.round(width / 2 - subW * 0.34),
        y: subY + subH - 12,
        w: Math.round(subW * 0.68),
        h: 34,
      },
      gradient: {
        kind: "radial",
        stops: [
          { offset: 0, color: "#0c0a08", opacity: 0.34 },
          { offset: 0.6, color: "#0c0a08", opacity: 0.14 },
          { offset: 1, color: "#0c0a08", opacity: 0 },
        ],
      },
    },

    // Bloque editorial inferior: Subtítulo izquierda + Precio dual en pastilla oscura derecha
    {
      id: "tbs_bottom_rule",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 10,
      shape: "line",
      rect: { x: safeZone.left, y: 984, w: innerW, h: 1.5 },
      fill: ink,
      opacity: 0.25,
    },
    fitTextNode({
      id: "tbs_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left, y: 1018, w: Math.round(innerW * 0.58), h: 120 },
      text: params.subheadline,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 34,
        minFontSize: 24,
        maxFontSize: 38,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.2,
        letterSpacingEm: -0.01,
        color: ink,
        align: "left",
        maxLines: 3,
      },
    }).node,

    {
      id: "tbs_price_box",
      type: "shape",
      role: "decoration",
      priority: 3,
      zIndex: 10,
      shape: "rect",
      rect: { x: width - safeZone.right - 310, y: 1014, w: 310, h: 126 },
      fill: badgeBg,
    },
    fitTextNode({
      id: "tbs_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      effectiveBgColor: badgeBg,
      rect: { x: width - safeZone.right - 294, y: 1028, w: 278, h: 64 },
      text: dual.usdText,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 58,
        minFontSize: 38,
        maxFontSize: 64,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: badgeFg,
        align: "center",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "tbs_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      effectiveBgColor: badgeBg,
      rect: { x: width - safeZone.right - 294, y: 1098, w: 278, h: 30 },
      text: dual.bsText,
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.04,
        color: badgeFg,
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Pie + BCV
    fitTextNode({
      id: "tbs_footer",
      type: "text",
      role: "footer",
      priority: 3,
      zIndex: 12,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 34, w: Math.round(innerW * 0.52), h: 28 },
      text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.city ?? ""}`.trim(),
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 19,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: ink,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "tbs_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left + Math.round(innerW * 0.54), y: height - safeZone.bottom - 34, w: Math.round(innerW * 0.46), h: 28 },
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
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
    cutout,
    scene: {
      schemaVersion: "1.0",
      sceneId: `kroma_tbs_${brand.brandId}`,
      brandId: brand.brandId,
      brandVersion: brand.version,
      layoutId: "cutout_text_behind_subject",
      format,
      polarity: isDarkStudio ? "dark" : "light",
      seed: 1601,
      artboard: {
        width,
        height,
        backgroundColor: bgBase,
        paperGrain: 0.04,
        safeZone,
        grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
      },
      nodes,
      metadata: {
        createdAt: new Date().toISOString(),
        bcvRate: params.bcvRate,
        bcvDate: params.bcvDate,
      },
    },
  };
}

/**
 * Arquetipo 2 (v1.6): 3D Pop-Out E-Commerce Card Poster
 * El producto recortado rompe físicamente el marco de color superior con sombra proyectada de estudio.
 */
export function buildProductPopOutCardPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  rawPhotoPath: string;
  cutoutTolerance?: number;
  workDir: string;
}): CutoutPosterResult {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const cutout = extractProductCutout({
    sourcePath: params.rawPhotoPath,
    outCutoutPngPath: join(params.workDir, `${brand.brandId}_pop_cutout.png`),
    outShadowPngPath: join(params.workDir, `${brand.brandId}_pop_shadow.png`),
    tolerance: params.cutoutTolerance ?? 34,
    shadowBlur: 20,
    shadowOpacity: 0.45,
  });

  const primLch = hexToOklch(brand.palette.primary);
  const darkBg = oklchToHex({ l: 0.14, c: Math.min(0.03, primLch.c * 0.35), h: primLch.h });
  const stageBg = oklchToHex({ l: 0.94, c: 0.018, h: primLch.h });
  const cream = ensureReadableForeground("#faf9f5", darkBg, 85).color;
  const muted = ensureReadableForeground("#cfc8be", darkBg, 55).color;
  const gold = ensureReadableForeground(brand.palette.secondary, darkBg, 62).color;

  // Escenario central: el producto nace AL RAS del borde inferior de la tarjeta
  // y rompe limpiamente el borde SUPERIOR (verdadero 3D Pop-Out sin tubos cortados en el aire)
  const cardX = safeZone.left + 32;
  const cardY = 250;
  const cardW = innerW - 64;
  const cardH = 510;

  const maxSubW = Math.round(cardW * 0.86);
  const maxSubH = Math.round(cardH * 1.16); // Sobresale 16% por arriba del marco!
  let subW = maxSubW;
  let subH = Math.round(subW / cutout.aspectRatio);
  if (subH > maxSubH) {
    subH = maxSubH;
    subW = Math.round(subH * cutout.aspectRatio);
  }
  const subX = Math.round(width / 2 - subW / 2);
  const subY = cardY + cardH - subH; // Base exactamente apoyada en el borde inferior del marco!

  const shPad = 0.12;
  const shW = Math.round(subW * (1 + shPad * 2));
  const shH = Math.round(subH * (1 + shPad * 2));
  const shX = subX - Math.round(subW * shPad) + 18;
  const shY = subY - Math.round(subH * shPad) + 22;

  const nodes: SceneNode[] = [
    // Cabecera superior
    fitTextNode({
      id: "pop_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left, y: safeZone.top, w: Math.round(innerW * 0.55), h: 32 },
      text: brand.name.toUpperCase(),
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 26,
        minFontSize: 18,
        maxFontSize: 28,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: cream,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "pop_kicker",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 12,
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
        color: gold,
        align: "right",
        maxLines: 1,
      },
    }).node,

    // Pedestal / Escenario luminoso detrás del producto recortado
    {
      id: "pop_stage_card",
      type: "shape",
      role: "decoration",
      priority: 2,
      zIndex: 3,
      shape: "rect",
      rect: { x: cardX, y: cardY, w: cardW, h: cardH },
      fill: stageBg,
    },
    {
      id: "pop_stage_outline",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 4,
      shape: "rect",
      rect: { x: cardX - 14, y: cardY - 14, w: cardW + 28, h: cardH + 28 },
      stroke: gold,
      strokeWidth: 1.4,
      opacity: 0.45,
    },

    // Sombra proyectada + Producto rompiendo el marco (3D Pop-Out)
    {
      id: "pop_cast_shadow",
      type: "image",
      role: "product_photo",
      priority: 1,
      zIndex: 6,
      assetId: "pop_cast_shadow",
      src: cutout.shadowPngPath,
      fit: "contain",
      focalPoint: { x: 0.5, y: 0.5 },
      rect: { x: shX, y: shY, w: shW, h: shH },
    },
    {
      id: "pop_subject",
      type: "image",
      role: "product_photo",
      priority: 5,
      zIndex: 8,
      assetId: "pop_subject",
      src: cutout.cutoutPngPath,
      fit: "contain",
      focalPoint: { x: 0.5, y: 0.5 },
      cutoutApplied: true,
      rect: { x: subX, y: subY, w: subW, h: subH },
    },

    // Titular + Subtítulo + Precio dual abajo
    fitTextNode({
      id: "pop_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      rect: { x: safeZone.left, y: 842, w: innerW, h: 120 },
      text: params.headline,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 74,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.06,
        letterSpacingEm: -0.02,
        color: cream,
        align: "left",
        maxLines: 2,
      },
    }).node,

    fitTextNode({
      id: "pop_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left, y: 984, w: Math.round(innerW * 0.58), h: 100 },
      text: params.subheadline,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 400,
        lineHeight: 1.38,
        letterSpacingEm: 0,
        color: muted,
        align: "left",
        maxLines: 3,
      },
    }).node,

    fitTextNode({
      id: "pop_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      rect: { x: safeZone.left + Math.round(innerW * 0.62), y: 978, w: Math.round(innerW * 0.38), h: 74 },
      text: dual.usdText,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 68,
        minFontSize: 46,
        maxFontSize: 74,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: gold,
        align: "right",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "pop_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left + Math.round(innerW * 0.62), y: 1058, w: Math.round(innerW * 0.38), h: 32 },
      text: dual.bsText,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: cream,
        align: "right",
        maxLines: 1,
      },
    }).node,

    // Pie + BCV
    fitTextNode({
      id: "pop_footer",
      type: "text",
      role: "footer",
      priority: 3,
      zIndex: 12,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 34, w: Math.round(innerW * 0.52), h: 28 },
      text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.city ?? ""}`.trim(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 19,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: cream,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "pop_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      rect: { x: safeZone.left + Math.round(innerW * 0.54), y: height - safeZone.bottom - 34, w: Math.round(innerW * 0.46), h: 28 },
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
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
    cutout,
    scene: {
      schemaVersion: "1.0",
      sceneId: `kroma_popout_${brand.brandId}`,
      brandId: brand.brandId,
      brandVersion: brand.version,
      layoutId: "cutout_3d_popout_card",
      format,
      polarity: "dark",
      seed: 1602,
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
    },
  };
}
