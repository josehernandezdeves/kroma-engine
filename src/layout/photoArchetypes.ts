/**
 * Kroma Render Core (KRC) — Photo-Integrated Studio Campaign Archetypes (v0.5)
 * Combina fotografía real de stock + máscaras clipPath + scrims adaptativos +
 * logos SVG vectoriales reales sobre nuestros lenguajes de diseño gráfico.
 */

import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { loadVectorLogoInline } from "../image/assetLoader.ts";
import { createAdaptiveScrim } from "../image/imagePipeline.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import {
  buildArchPath,
  buildArtDecoSteppedFramePath,
  buildMemphisZigzagPath,
  buildSlicedSunPath,
  buildStarburstPath,
  buildSunburstRaysPath,
} from "../vectors/vectorSynthesizer.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/* ============================================================================
 * P1. NIKE — FULL-BLEED KINETIC SPORT (Foto acción + Scrim adaptativo + Logo SVG)
 * ============================================================================ */
export function buildPhotoKineticSportCampaign(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  kicker: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const midnight = "#0a0f1c";
  const cobalt = "#1b55f5";
  const signalRed = "#d92626";
  const white = "#f7f9fc";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Fotografía a sangre completa (full-bleed)
  nodes.push({
    id: "p_kin_photo",
    type: "image",
    role: "product_photo",
    priority: 1,
    zIndex: 1,
    locked: true,
    assetId: "runner",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.35 },
    rect: { x: 0, y: 0, w: width, h: height },
  });

  // Scrim cinematográfico continuo de arriba a abajo (cero cortes horizontales!)
  nodes.push({
    id: "p_kin_scrim_full",
    type: "shape",
    role: "scrim",
    priority: 1,
    zIndex: 3,
    shape: "rect",
    rect: { x: 0, y: 0, w: width, h: height },
    gradient: {
      kind: "linear",
      angleDeg: 180,
      stops: [
        { offset: 0, color: midnight, opacity: 0.62 },
        { offset: 0.24, color: midnight, opacity: 0.0 },
        { offset: 0.44, color: midnight, opacity: 0.08 },
        { offset: 0.72, color: midnight, opacity: 0.82 },
        { offset: 1, color: midnight, opacity: 0.95 },
      ],
    },
  });

  // Franjas cinéticas diagonales estilo Mexico '68 cruzando detrás del titular
  [cobalt, signalRed].forEach((col, i) => {
    nodes.push({
      id: `p_kin_stripe_${i}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 4,
      rotationDeg: -8,
      shape: "rect",
      fill: col,
      opacity: 0.85,
      rect: { x: -80, y: 740 + i * 24, w: width + 160, h: 12 },
    });
  });

  // Logo vectorial real (Nike Swoosh) ópticamente normalizado y alineado con el kicker
  nodes.push({
    id: "p_kin_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 98, 34, white, "left"),
    aspectRatio: 98 / 34,
    rect: { x: safeZone.left, y: safeZone.top + 4, w: 98, h: 34 },
  });

  nodes.push(
    fitTextNode({
      id: "p_kin_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: midnight,
      rect: { x: safeZone.left + innerW * 0.45, y: safeZone.top + 10, w: innerW * 0.55, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: white,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular monumental sobre scrim inferior
  const textY = 812;
  nodes.push(
    fitTextNode({
      id: "p_kin_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: textY, w: innerW, h: 196 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 104,
        minFontSize: 64,
        maxFontSize: 110,
        fontWeight: 900,
        fontStyle: "italic",
        lineHeight: 0.92,
        letterSpacingEm: -0.02,
        color: white,
        align: "left",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "p_kin_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: textY + 210, w: innerW * 0.58, h: 86 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 15,
        maxFontSize: 19,
        fontWeight: 500,
        lineHeight: 1.45,
        letterSpacingEm: 0,
        color: "#dce5f2",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // Bloque rojo de precio
  const pW = 290;
  const pH = 136;
  const pX = width - safeZone.right - pW;
  const pY = textY + 206;
  nodes.push({
    id: "p_kin_price_box",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: signalRed,
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "p_kin_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: signalRed,
      rect: { x: pX + 18, y: pY + 20, w: pW - 36, h: 66 },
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
      id: "p_kin_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: signalRed,
      rect: { x: pX + 18, y: pY + 94, w: pW - 36, h: 24 },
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
  const footY = height - safeZone.bottom - 30;
  nodes.push(
    fitTextNode({
      id: "p_kin_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: midnight,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.52, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: white,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_kin_bcv",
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
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: "#93c5fd",
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `photo_kinetic_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_kinetic_sport",
    format,
    polarity: "dark",
    seed: 101,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: midnight, paperGrain: 0.022 },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P2. STARBUCKS RESERVE — NEO-BRUTALIST PHOTO POSTER (Foto enmarcada + Starburst)
 * ============================================================================ */
export function buildPhotoNeoBrutalistCafe(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  badgeTop: string;
  headline: string;
  description: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const forest = "#133024";
  const cream = "#faf3e3";
  const ochre = "#f0b429";
  const rust = "#a32914";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Marco impreso
  nodes.push({
    id: "p_nb_frame",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: "none",
    stroke: cream,
    strokeWidth: 3,
    rect: { x: 34, y: 34, w: width - 68, h: height - 68 },
  });

  // Banda superior ocre con logo Starbucks SVG + kicker
  nodes.push({
    id: "p_nb_ribbon",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 8,
    locked: true,
    shape: "rect",
    fill: ochre,
    stroke: "#091812",
    strokeWidth: 3,
    hardShadow: { dx: 7, dy: 7, color: "#091812" },
    rect: { x: safeZone.left, y: safeZone.top, w: innerW, h: 68 },
  });
  nodes.push({
    id: "p_nb_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 46, 46, forest),
    aspectRatio: 1,
    rect: { x: safeZone.left + 18, y: safeZone.top + 11, w: 46, h: 46 },
  });
  nodes.push(
    fitTextNode({
      id: "p_nb_brand_txt",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: ochre,
      rect: { x: safeZone.left + 78, y: safeZone.top + 20, w: innerW * 0.44, h: 28 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 21,
        minFontSize: 16,
        maxFontSize: 23,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.04,
        color: forest,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_nb_badge_r",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.badgeTop.toUpperCase(),
      effectiveBgColor: ochre,
      rect: { x: safeZone.left + innerW * 0.56, y: safeZone.top + 22, w: innerW * 0.44 - 22, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.08,
        color: forest,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Fotografía real de café enmarcada con borde crema + sombra dura negra
  const photoY = safeZone.top + 106;
  const photoH = 470;
  nodes.push({
    id: "p_nb_photo_frame",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 5,
    shape: "rect",
    fill: cream,
    stroke: "#091812",
    strokeWidth: 4,
    hardShadow: { dx: 10, dy: 10, color: "#091812" },
    rect: { x: safeZone.left, y: photoY, w: innerW, h: photoH },
  });
  nodes.push({
    id: "p_nb_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 6,
    locked: true,
    assetId: "coffee",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: safeZone.left + 12, y: photoY + 12, w: innerW - 24, h: photoH - 24 },
  });

  // Starburst de precio solapado sobre la esquina inferior derecha de la foto (dentro de safeZone)
  const sbR = 122;
  const sbCx = width - safeZone.right - 126;
  const sbCy = photoY + photoH - 24;
  nodes.push({
    id: "p_nb_starburst",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 14,
    locked: true,
    shape: "path",
    fill: rust,
    stroke: "#091812",
    strokeWidth: 3,
    rect: { x: sbCx - sbR, y: sbCy - sbR, w: sbR * 2, h: sbR * 2 },
    pathData: buildStarburstPath(sbCx, sbCy, sbR, sbR * 0.84, 18),
  });
  nodes.push(
    fitTextNode({
      id: "p_nb_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 15,
      locked: true,
      rotationDeg: -8,
      text: dual.usdText,
      effectiveBgColor: rust,
      rect: { x: sbCx - 96, y: sbCy - 48, w: 192, h: 66 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 60,
        minFontSize: 40,
        maxFontSize: 64,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: cream,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_nb_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 15,
      locked: true,
      rotationDeg: -8,
      text: dual.bsText,
      effectiveBgColor: rust,
      rect: { x: sbCx - 92, y: sbCy + 24, w: 184, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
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

  // Titular monumental + descripción bajo la foto
  const headY = photoY + photoH + 54;
  nodes.push(
    fitTextNode({
      id: "p_nb_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: forest,
      rect: { x: safeZone.left, y: headY, w: innerW * 0.72, h: 200 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 80,
        minFontSize: 54,
        maxFontSize: 86,
        fontWeight: 700,
        lineHeight: 0.98,
        letterSpacingEm: -0.02,
        color: cream,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "p_nb_desc",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.description,
      effectiveBgColor: forest,
      rect: { x: safeZone.left, y: headY + 216, w: innerW * 0.85, h: 72 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 19,
        minFontSize: 15,
        maxFontSize: 20,
        fontWeight: 500,
        lineHeight: 1.4,
        letterSpacingEm: 0,
        color: ochre,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Footer
  const footY = height - safeZone.bottom - 32;
  nodes.push(
    fitTextNode({
      id: "p_nb_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: forest,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.52, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: cream,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_nb_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: forest,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: ochre,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `photo_cafe_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_neobrutalist_cafe",
    format,
    polarity: "dark",
    seed: 102,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: forest, paperGrain: 0.032 },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P3. ZARA BEAUTY — ARCH-MASKED LUXURY APOTHECARY (clipPath Arco + Logo SVG)
 * ============================================================================ */
export function buildPhotoLuxuryArch(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  seasonTag: string;
  headline: string;
  description: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const alabaster = "#f6f2ea";
  const charcoal = "#1a1917";
  const gold = "#967642";
  const sage = "#5c6658";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Logo Zara SVG centrado ópticamente con presencia editorial
  nodes.push({
    id: "p_lux_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 176, 56, charcoal, "center"),
    aspectRatio: 176 / 56,
    rect: { x: width * 0.5 - 88, y: safeZone.top, w: 176, h: 56 },
  });

  // Fotografía de cosmética recortada con clipPath en Arco Mediterráneo + hairline dorada offset
  const archW = 540;
  const archH = 600;
  const archX = (width - archW) * 0.5;
  const archY = safeZone.top + 80;
  nodes.push({
    id: "p_lux_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 4,
    locked: true,
    assetId: "skincare",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    clipPathData: buildArchPath(archX, archY, archW, archH),
    rect: { x: archX, y: archY, w: archW, h: archH },
  });
  nodes.push({
    id: "p_lux_arch_line",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "path",
    fill: "none",
    stroke: gold,
    strokeWidth: 1.6,
    rect: { x: archX + 16, y: archY - 14, w: archW, h: archH },
    pathData: buildArchPath(archX + 16, archY - 14, archW, archH),
  });

  // Micro-tag + Titular Serif editorial debajo del arco
  const textY = archY + archH + 46;
  nodes.push(
    fitTextNode({
      id: "p_lux_tag",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.seasonTag.toUpperCase(),
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left, y: textY, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: sage,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "p_lux_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left + 20, y: textY + 34, w: innerW - 40, h: 86 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.05,
        letterSpacingEm: -0.01,
        color: charcoal,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "p_lux_desc",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.description,
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left + 80, y: textY + 128, w: innerW - 160, h: 52 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 19,
        minFontSize: 15,
        maxFontSize: 20,
        fontWeight: 400,
        lineHeight: 1.4,
        letterSpacingEm: 0,
        color: sage,
        align: "center",
        maxLines: 2,
      },
    }).node
  );

  // Precio editorial centrado + BCV
  nodes.push(
    fitTextNode({
      id: "p_lux_price",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${dual.usdText}   ·   ${dual.bsText}`,
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left, y: textY + 204, w: innerW, h: 42 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 34,
        minFontSize: 24,
        maxFontSize: 36,
        fontWeight: 600,
        lineHeight: 1.05,
        letterSpacingEm: 0.04,
        color: charcoal,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  const footY = height - safeZone.bottom - 28;
  nodes.push(
    fitTextNode({
      id: "p_lux_foot",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left, y: footY, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: sage,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `photo_lux_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_luxury_arch",
    format,
    polarity: "light",
    seed: 103,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: alabaster, paperGrain: 0.028 },
    grid: { kind: "golden", columns: 1, rows: 10, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P4. ADIDAS — BRUTALIST CONCRETE PHOTO GRID (Foto en celda + Acid Lime + Logo)
 * ============================================================================ */
export function buildPhotoBrutalistSneaker(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  code: string;
  headline: string;
  modelSpec: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const concrete = "#e5e3dc";
  const black = "#0e0e0e";
  const lime = "#c8ff00";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  const topY = safeZone.top;
  const totalH = height - safeZone.top - safeZone.bottom;
  const row1H = 74;
  const photoH = 490;
  const bandH = 166;
  const footH = 68;
  const midH = totalH - row1H - photoH - bandH - footH;

  // Marco brutalista exterior
  nodes.push({
    id: "p_br_outer",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 8,
    shape: "rect",
    fill: "none",
    stroke: black,
    strokeWidth: 3.5,
    rect: { x: safeZone.left, y: topY, w: innerW, h: totalH },
  });

  // Fila 1: Logo Nike ópticamente normalizado + Código de drop
  nodes.push({
    id: "p_br_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 88, 30, black, "left"),
    aspectRatio: 88 / 30,
    rect: { x: safeZone.left + 24, y: topY + 22, w: 88, h: 30 },
  });
  nodes.push(
    fitTextNode({
      id: "p_br_code",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.code.toUpperCase(),
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + innerW * 0.4, y: topY + 26, w: innerW * 0.6 - 24, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.1,
        color: black,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Fila 2: Fotografía cruda de sneaker encajada en la celda
  nodes.push({
    id: "p_br_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 3,
    locked: true,
    assetId: "sneaker",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: safeZone.left + 2, y: topY + row1H, w: innerW - 4, h: photoH },
  });

  // Fila 3: Banda Acid Lime con titular condensado enorme
  const bandY = topY + row1H + photoH;
  nodes.push({
    id: "p_br_lime",
    type: "shape",
    role: "badge",
    priority: 4,
    zIndex: 5,
    locked: true,
    shape: "rect",
    fill: lime,
    rect: { x: safeZone.left + 2, y: bandY, w: innerW - 4, h: bandH },
  });
  nodes.push(
    fitTextNode({
      id: "p_br_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: lime,
      rect: { x: safeZone.left + 26, y: bandY + 18, w: innerW - 52, h: bandH - 26 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 132,
        minFontSize: 78,
        maxFontSize: 138,
        fontWeight: 900,
        lineHeight: 0.92,
        letterSpacingEm: -0.02,
        color: black,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Líneas estructurales negras
  [topY + row1H, bandY, bandY + bandH, bandY + bandH + midH].forEach((ly, i) => {
    nodes.push({
      id: `p_br_h_${i}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 9,
      shape: "line",
      stroke: black,
      strokeWidth: 3,
      rect: { x: safeZone.left, y: ly, w: innerW, h: 3 },
    });
  });

  // Fila 4: Specs (izq) + Precio (der)
  const midY = bandY + bandH;
  const splitX = safeZone.left + Math.round(innerW * 0.56);
  nodes.push({
    id: "p_br_v",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 9,
    shape: "line",
    stroke: black,
    strokeWidth: 3,
    rect: { x: splitX, y: midY, w: 0, h: midH },
  });

  nodes.push(
    fitTextNode({
      id: "p_br_spec",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.modelSpec,
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + 26, y: midY + 34, w: splitX - safeZone.left - 52, h: midH - 56 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 600,
        lineHeight: 1.5,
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
      id: "p_br_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: concrete,
      rect: { x: splitX + 24, y: midY + 54, w: pCellW - 48, h: 112 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 110,
        minFontSize: 68,
        maxFontSize: 116,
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
      id: "p_br_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: concrete,
      rect: { x: splitX + 24, y: midY + 178, w: pCellW - 48, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 19,
        minFontSize: 14,
        maxFontSize: 20,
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

  // Footer
  const footY = midY + midH + 22;
  nodes.push(
    fitTextNode({
      id: "p_br_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + 24, y: footY, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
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
      id: "p_br_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: concrete,
      rect: { x: safeZone.left + innerW * 0.54, y: footY, w: innerW * 0.46 - 24, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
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
    sceneId: `photo_brut_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_brutalist_concrete",
    format,
    polarity: "light",
    seed: 104,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: concrete, paperGrain: 0.036 },
    grid: { kind: "modular", columns: 2, rows: 5, gutter: 0, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P5. SONY — 1980s CITY POP PHOTO + SLICED SUN + MEMPHIS
 * ============================================================================ */
export function buildPhotoCityPopSony(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  catalogTag: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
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

  // Logo Sony SVG ópticamente normalizado y alineado con el kicker
  nodes.push({
    id: "p_cp_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 152, 30, indigo, "left"),
    aspectRatio: 152 / 30,
    rect: { x: safeZone.left, y: safeZone.top + 2, w: 152, h: 30 },
  });
  nodes.push(
    fitTextNode({
      id: "p_cp_cat",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.catalogTag.toUpperCase(),
      effectiveBgColor: cream,
      rect: { x: safeZone.left + innerW * 0.45, y: safeZone.top + 6, w: innerW * 0.55, h: 24 },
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

  // Panel split 80s: izquierda foto real de vinilos (62%) + derecha bloque índigo/turquesa con sol rebanado (38%)
  const artY = safeZone.top + 64;
  const artH = 470;
  const photoW = Math.round(innerW * 0.62);
  const graphicX = safeZone.left + photoW + 18;
  const graphicW = innerW - photoW - 18;

  nodes.push({
    id: "p_cp_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 4,
    locked: true,
    assetId: "vinyl",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: safeZone.left, y: artY, w: photoW, h: artH },
  });

  nodes.push({
    id: "p_cp_sky",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: indigo,
    rect: { x: graphicX, y: artY, w: graphicW, h: artH * 0.68 },
  });
  nodes.push({
    id: "p_cp_pool",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: turq,
    rect: { x: graphicX, y: artY + artH * 0.68, w: graphicW, h: artH * 0.32 },
  });
  nodes.push({
    id: "p_cp_sun",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "path",
    fill: sun,
    rect: { x: graphicX + graphicW * 0.5 - 92, y: artY + 62, w: 184, h: 184 },
    pathData: buildSlicedSunPath(graphicX + graphicW * 0.5, artY + 156, 92),
  });
  nodes.push({
    id: "p_cp_zigzag",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "path",
    fill: "none",
    stroke: coral,
    strokeWidth: 7,
    rect: { x: graphicX + 26, y: artY + artH - 48, w: 200, h: 30 },
    pathData: buildMemphisZigzagPath(graphicX + 26, artY + artH - 26, 8, 24, 20),
  });

  // Titular + Specs + Precio
  const lowerY = artY + artH + 46;
  nodes.push(
    fitTextNode({
      id: "p_cp_head",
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
      id: "p_cp_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: lowerY + 190, w: innerW * 0.58, h: 112 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 600,
        lineHeight: 1.48,
        letterSpacingEm: 0,
        color: indigo,
        align: "left",
        maxLines: 4,
      },
    }).node
  );

  const pW = 300;
  const pH = 144;
  const pX = width - safeZone.right - pW - 8;
  const pY = lowerY + 188;
  nodes.push({
    id: "p_cp_pbox",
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
      id: "p_cp_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: indigo,
      rect: { x: pX + 20, y: pY + 22, w: pW - 40, h: 66 },
      style: {
        fontFamily: "URW Gothic",
        fontSize: 64,
        minFontSize: 44,
        maxFontSize: 68,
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
      id: "p_cp_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: indigo,
      rect: { x: pX + 20, y: pY + 96, w: pW - 40, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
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
  const footY = height - safeZone.bottom - 30;
  nodes.push(
    fitTextNode({
      id: "p_cp_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: cream,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.52, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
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
      id: "p_cp_bcv",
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
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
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
    sceneId: `photo_citypop_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_citypop_80s",
    format,
    polarity: "light",
    seed: 105,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: cream, paperGrain: 0.03 },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P6. IKEA — SCANDINAVIAN PHOTO CATALOG (Foto de lámpara + Logo IKEA SVG)
 * ============================================================================ */
export function buildPhotoScandinavianIkea(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  collectionTag: string;
  objectName: string;
  description: string;
  specs: Array<[string, string]>;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const oat = "#f2eee6";
  const charcoal = "#21201d";
  const muted = "#5c574e";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  nodes.push({
    id: "p_sc_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 110, 38, charcoal, "left"),
    aspectRatio: 110 / 38,
    rect: { x: safeZone.left, y: safeZone.top, w: 110, h: 38 },
  });
  nodes.push(
    fitTextNode({
      id: "p_sc_col",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.collectionTag.toUpperCase(),
      effectiveBgColor: oat,
      rect: { x: safeZone.left + innerW * 0.45, y: safeZone.top + 8, w: innerW * 0.55, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: muted,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Fotografía real de producto nórdico limpia en ventana editorial
  const heroY = safeZone.top + 58;
  const heroH = 510;
  nodes.push({
    id: "p_sc_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 4,
    locked: true,
    assetId: "lamp",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: safeZone.left, y: heroY, w: innerW, h: heroH },
  });

  // Ficha técnica limpia
  const infoY = heroY + heroH + 46;
  nodes.push(
    fitTextNode({
      id: "p_sc_name",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.objectName,
      effectiveBgColor: oat,
      rect: { x: safeZone.left, y: infoY, w: innerW * 0.68, h: 64 },
      style: {
        fontFamily: "Noto Sans",
        fontSize: 48,
        minFontSize: 34,
        maxFontSize: 52,
        fontWeight: 300,
        lineHeight: 1.06,
        letterSpacingEm: -0.02,
        color: charcoal,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_sc_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: oat,
      rect: { x: safeZone.left + innerW * 0.7, y: infoY + 2, w: innerW * 0.3, h: 50 },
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
      id: "p_sc_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: oat,
      rect: { x: safeZone.left + innerW * 0.7, y: infoY + 58, w: innerW * 0.3, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: muted,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_sc_desc",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.description,
      effectiveBgColor: oat,
      rect: { x: safeZone.left, y: infoY + 72, w: innerW * 0.66, h: 64 },
      style: {
        fontFamily: "Noto Sans",
        fontSize: 19,
        minFontSize: 15,
        maxFontSize: 20,
        fontWeight: 400,
        lineHeight: 1.45,
        letterSpacingEm: 0,
        color: "#4a463f",
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // 3 filas de especificación
  const tblY = infoY + 168;
  params.specs.slice(0, 3).forEach(([k, v], idx) => {
    const ry = tblY + idx * 52;
    nodes.push({
      id: `p_sc_line_${idx}`,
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
        id: `p_sc_k_${idx}`,
        type: "text",
        role: "kicker",
        priority: 4,
        zIndex: 10,
        locked: true,
        text: k.toUpperCase(),
        effectiveBgColor: oat,
        rect: { x: safeZone.left, y: ry + 15, w: innerW * 0.36, h: 22 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 13,
          minFontSize: 11,
          maxFontSize: 14,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: muted,
          align: "left",
          uppercase: true,
          maxLines: 1,
        },
      }).node
    );
    nodes.push(
      fitTextNode({
        id: `p_sc_v_${idx}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 10,
        locked: true,
        text: v,
        effectiveBgColor: oat,
        rect: { x: safeZone.left + innerW * 0.38, y: ry + 13, w: innerW * 0.62, h: 26 },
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

  const footY = height - safeZone.bottom - 30;
  nodes.push(
    fitTextNode({
      id: "p_sc_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: oat,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.52, h: 24 },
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
      id: "p_sc_bcv",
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
        color: muted,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `photo_scandi_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_scandinavian_catalog",
    format,
    polarity: "light",
    seed: 106,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: oat, paperGrain: 0.025 },
    grid: { kind: "modular", columns: 2, rows: 10, gutter: 24, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P7. FERRARI CLUB / GALA — ART DECO PHOTO ARCH (Foto cóctel + Marco escalonado)
 * ============================================================================ */
export function buildPhotoArtDecoGala(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  kicker: string;
  headline: string;
  subtitle: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const emerald = "#09211d";
  const goldLight = "#f2d896";
  const goldMid = "#cfa24a";
  const ivory = "#f7f1e3";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Rayos Sunburst + Doble marco escalonado Art Deco
  nodes.push({
    id: "p_ad_sunburst",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "path",
    fill: "none",
    stroke: goldMid,
    strokeWidth: 1.4,
    opacity: 0.34,
    rect: { x: 0, y: 0, w: width, h: 380 },
    pathData: buildSunburstRaysPath(width * 0.5, 340, 88, 300, 23, -172, -8),
  });
  nodes.push({
    id: "p_ad_f1",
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
    id: "p_ad_f2",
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

  // Halo esmeralda circular para aislar el emblema Ferrari de los rayos sunburst
  nodes.push({
    id: "p_ad_logo_halo",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 10,
    shape: "circle",
    fill: emerald,
    stroke: goldMid,
    strokeWidth: 1.2,
    rect: { x: width * 0.5 - 46, y: safeZone.top - 8, w: 92, h: 92 },
  });
  nodes.push({
    id: "p_ad_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 44, 62, goldLight, "center"),
    aspectRatio: 44 / 62,
    rect: { x: width * 0.5 - 22, y: safeZone.top + 7, w: 44, h: 62 },
  });

  // Fotografía de cóctel recortada en marco escalonado Art Deco central
  const pW = 540;
  const pH = 420;
  const pX = (width - pW) * 0.5;
  const pY = safeZone.top + 114;
  nodes.push({
    id: "p_ad_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 5,
    locked: true,
    assetId: "cocktail",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    clipPathData: buildArtDecoSteppedFramePath(pX, pY, pW, pH, 24),
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push({
    id: "p_ad_photo_border",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "path",
    fill: "none",
    stroke: goldLight,
    strokeWidth: 1.8,
    rect: { x: pX, y: pY, w: pW, h: pH },
    pathData: buildArtDecoSteppedFramePath(pX, pY, pW, pH, 24),
  });

  // Kicker + Headline + Subtitle simétricos
  const textY = pY + pH + 42;
  nodes.push(
    fitTextNode({
      id: "p_ad_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 40, y: textY, w: innerW - 80, h: 24 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.28,
        color: goldLight,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_ad_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 20, y: textY + 34, w: innerW - 40, h: 170 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 92,
        minFontSize: 58,
        maxFontSize: 98,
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
  nodes.push(
    fitTextNode({
      id: "p_ad_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subtitle,
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 60, y: textY + 218, w: innerW - 120, h: 40 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.25,
        letterSpacingEm: 0.02,
        color: goldLight,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  // Precio dorado centrado
  nodes.push(
    fitTextNode({
      id: "p_ad_price",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${dual.usdText}   ·   ${dual.bsText}`,
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 40, y: textY + 282, w: innerW - 80, h: 48 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 40,
        minFontSize: 28,
        maxFontSize: 44,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.04,
        color: ivory,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  const footY = height - safeZone.bottom - 52;
  nodes.push(
    fitTextNode({
      id: "p_ad_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`.toUpperCase(),
      effectiveBgColor: emerald,
      rect: { x: safeZone.left + 20, y: footY, w: innerW - 40, h: 24 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.14,
        color: goldLight,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `photo_artdeco_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_artdeco_gala",
    format,
    polarity: "dark",
    seed: 107,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: emerald, paperGrain: 0.028 },
    grid: { kind: "golden", columns: 1, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P8. JAPANESE OMAKASE — IG STORY 9:16 WITH EDITORIAL PHOTO SPLIT
 * ============================================================================ */
export function buildPhotoJapaneseMaStory(params: {
  brand: BrandDNA;
  photoPath: string;
  verticalTitle: string;
  headline: string;
  body: string;
  hankoText: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_story";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const ricePaper = "#f4f0e7";
  const sumi = "#151515";
  const hankoRed = "#c42820";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  const spineX = safeZone.left + Math.round(innerW * 0.72);
  const leftW = spineX - safeZone.left - 36;

  // Línea vertical arquitectónica
  nodes.push({
    id: "p_jp_spine_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "line",
    stroke: sumi,
    strokeWidth: 1.4,
    rect: { x: spineX, y: safeZone.top, w: 0, h: height - safeZone.top - safeZone.bottom },
  });

  // Fotografía editorial de sushi en el bloque superior izquierdo (respetando Ma y eje vertical)
  nodes.push({
    id: "p_jp_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 3,
    locked: true,
    assetId: "sushi",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: safeZone.left, y: safeZone.top, w: leftW, h: 610 },
  });

  // Espina vertical gigante -90° a la derecha
  nodes.push(
    fitTextNode({
      id: "p_jp_vertical",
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

  // Bloque editorial debajo de la foto
  const blockY = safeZone.top + 668;
  nodes.push(
    fitTextNode({
      id: "p_jp_brand",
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
      id: "p_jp_head",
      type: "text",
      role: "subheadline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left, y: blockY + 42, w: leftW, h: 168 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 62,
        minFontSize: 42,
        maxFontSize: 66,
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
      id: "p_jp_body",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.body,
      effectiveBgColor: ricePaper,
      rect: { x: safeZone.left, y: blockY + 234, w: leftW, h: 120 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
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

  // Sello Hanko + Precio dual
  const priceY = blockY + 404;
  nodes.push({
    id: "p_jp_hanko",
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
      id: "p_jp_hanko_txt",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.hankoText,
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
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "p_jp_usd",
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
      id: "p_jp_bs",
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

  // Footer
  const footY = height - safeZone.bottom - 44;
  nodes.push(
    fitTextNode({
      id: "p_jp_foot",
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
    sceneId: `photo_jp_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_japanese_ma_story",
    format,
    polarity: "light",
    seed: 108,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: ricePaper, paperGrain: 0.032 },
    grid: { kind: "swiss_asymmetric", columns: 4, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.5.0",
      createdAt: new Date().toISOString(),
    },
  };
}
