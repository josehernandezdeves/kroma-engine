/**
 * Kroma Prisma Engine (v0.9) — Smart CV-Adapted Editorial Photo Poster
 * Usa saliencia real (smartCropPhoto), armonización cromática sutil con brand.json
 * y medición píxel a píxel de luminancia/ruido (measureRegionLegibility) para
 * calcular la opacidad EXACTA del scrim superior e inferior.
 */

import { join } from "node:path";
import {
  ensureReadableForeground,
  hexToOklch,
  oklchToHex,
} from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { loadVectorLogoInline } from "../image/assetLoader.ts";
import {
  analyzePhotoSaliency,
  measureRegionLegibility,
  smartCropPhoto,
  type RegionLegibility,
  type SaliencyAnalysis,
} from "../image/photoIntelligence.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

export interface SmartPhotoPosterResult {
  scene: SceneGraph;
  saliency: SaliencyAnalysis;
  topLegibility: RegionLegibility;
  bottomLegibility: RegionLegibility;
  croppedPhotoPath: string;
}

export function buildSmartAdaptedPhotoPoster(params: {
  brand: BrandDNA;
  rawPhotoPath: string;
  logoSvgPath?: string;
  format?: CanvasFormatId;
  kicker: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  workDir: string;
}): SmartPhotoPosterResult {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  // 1. Análisis de saliencia real en la foto original
  const saliency = analyzePhotoSaliency(params.rawPhotoPath);

  // 2. Smart Crop exacto al aspect ratio del formato + Color Harmonization sutil con la marca
  const croppedPhotoPath = join(
    params.workDir,
    `${params.brand.brandId}_${format}_smartcrop.jpg`
  );
  smartCropPhoto({
    sourcePath: params.rawPhotoPath,
    outPath: croppedPhotoPath,
    targetWidth: width,
    targetHeight: height,
    focalPoint: saliency.focalPoint,
    harmonizeHex: params.brand.palette.primary,
    harmonizeStrength: 0.06,
  });

  // 3. Medición píxel a píxel de luminancia y ruido bajo cabecera y zona de titular
  const topLegibility = measureRegionLegibility({
    photoPath: croppedPhotoPath,
    region: { x0: 0.06, y0: 0.03, x1: 0.94, y1: 0.22 },
    desiredTextColor: "#f8fafc",
  });
  const bottomLegibility = measureRegionLegibility({
    photoPath: croppedPhotoPath,
    region: { x0: 0.06, y0: 0.56, x1: 0.94, y1: 0.96 },
    desiredTextColor: "#f8fafc",
  });

  const darkTint = params.brand.palette.neutralDark;
  const white = "#f8f7f3";
  const accent = params.brand.palette.accent;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Fotografía smart-cropped full-bleed
  nodes.push({
    id: "smart_photo",
    type: "image",
    role: "product_photo",
    priority: 1,
    zIndex: 1,
    locked: true,
    assetId: "smart_photo",
    src: croppedPhotoPath,
    fit: "cover",
    focalPoint: saliency.focalPoint,
    localLuminance: bottomLegibility.meanLuminance,
    localVariance: bottomLegibility.stdLuminance,
    rect: { x: 0, y: 0, w: width, h: height },
  });

  // Scrim continuo calibrado EXACTAMENTE por las mediciones de píxel reales
  const topOp = topLegibility.needsScrim ? topLegibility.recommendedScrimOpacity : 0.18;
  const botOp = bottomLegibility.needsScrim
    ? Math.max(0.74, bottomLegibility.recommendedScrimOpacity)
    : 0.48;

  nodes.push({
    id: "smart_adaptive_scrim",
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
        { offset: 0, color: darkTint, opacity: topOp },
        { offset: 0.24, color: darkTint, opacity: 0.0 },
        { offset: 0.46, color: darkTint, opacity: 0.05 },
        { offset: 0.72, color: darkTint, opacity: botOp * 0.85 },
        { offset: 1, color: darkTint, opacity: Math.min(0.95, botOp + 0.1) },
      ],
    },
  });

  // Cabecera: Logo SVG ópticamente normalizado (o wordmark) + Kicker
  if (params.logoSvgPath) {
    nodes.push({
      id: "smart_logo",
      type: "logo",
      role: "logo",
      priority: 5,
      zIndex: 12,
      locked: true,
      variant: "mono_light",
      src: params.logoSvgPath,
      svgInline: loadVectorLogoInline(params.logoSvgPath, 112, 36, white, "left"),
      aspectRatio: 112 / 36,
      rect: { x: safeZone.left, y: safeZone.top, w: 112, h: 36 },
    });
  } else {
    nodes.push(
      fitTextNode({
        id: "smart_brand_txt",
        type: "text",
        role: "logo",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: params.brand.name.toUpperCase(),
        effectiveBgColor: darkTint,
        rect: { x: safeZone.left, y: safeZone.top + 4, w: innerW * 0.48, h: 28 },
        style: {
          fontFamily: params.brand.typography.displayFamily,
          fontSize: 22,
          minFontSize: 16,
          maxFontSize: 24,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: white,
          align: "left",
          uppercase: true,
          maxLines: 1,
        },
      }).node
    );
  }

  nodes.push(
    fitTextNode({
      id: "smart_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: darkTint,
      rect: { x: safeZone.left + innerW * 0.5, y: safeZone.top + 8, w: innerW * 0.5, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 11,
        maxFontSize: 15,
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

  // Bloque inferior de titular + subheadline + precio
  const isTall = format === "ig_story" || format === "wa_status";
  const textY = isTall ? height - safeZone.bottom - 410 : height - safeZone.bottom - 385;

  nodes.push(
    fitTextNode({
      id: "smart_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: darkTint,
      rect: { x: safeZone.left, y: textY, w: innerW, h: 175 },
      style: {
        fontFamily: params.brand.typography.displayFamily,
        fontSize: 82,
        minFontSize: 52,
        maxFontSize: 88,
        fontWeight: 700,
        fontStyle: params.brand.typography.displayFamily.includes("Serif") ? "italic" : "normal",
        lineHeight: 0.98,
        letterSpacingEm: params.brand.typography.displayTrackingEm,
        color: white,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "smart_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: darkTint,
      rect: { x: safeZone.left, y: textY + 190, w: innerW * 0.58, h: 86 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 500,
        lineHeight: 1.45,
        letterSpacingEm: 0,
        color: "#e2e0d8",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // Precio en bloque sólido con garantía OKLCH (evita medios tonos de bajo contraste)
  const pW = 290;
  const pH = 128;
  const pX = width - safeZone.right - pW;
  const pY = textY + 184;
  const pOk = hexToOklch(params.brand.palette.primary);
  const badgeBg =
    pOk.l > 0.48 && pOk.l < 0.76
      ? oklchToHex({ l: 0.36, c: Math.min(0.16, pOk.c), h: pOk.h })
      : params.brand.palette.primary;
  const badgeText = ensureReadableForeground(white, badgeBg, 65, 5.0).color;
  nodes.push({
    id: "smart_pbox",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: badgeBg,
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "smart_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: badgeBg,
      rect: { x: pX + 18, y: pY + 18, w: pW - 36, h: 62 },
      style: {
        fontFamily: params.brand.typography.displayFamily,
        fontSize: 58,
        minFontSize: 38,
        maxFontSize: 62,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: badgeText,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "smart_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: badgeBg,
      rect: { x: pX + 18, y: pY + 86, w: pW - 36, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: badgeText,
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
      id: "smart_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: darkTint,
      rect: { x: safeZone.left, y: footY, w: innerW * 0.5, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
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
      id: "smart_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: darkTint,
      rect: { x: safeZone.left + innerW * 0.52, y: footY, w: innerW * 0.48, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: accent,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  const scene: SceneGraph = {
    schemaVersion: "1.1",
    sceneId: `smart_cv_${params.brand.brandId}_${format}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "smart_cv_adapted_photo",
    format,
    polarity: "dark",
    seed: 901,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: darkTint, paperGrain: 0.024 },
    grid: { kind: "golden", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.9.0",
      createdAt: new Date().toISOString(),
    },
  };

  return { scene, saliency, topLegibility, bottomLegibility, croppedPhotoPath };
}
