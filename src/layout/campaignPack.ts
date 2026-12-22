/**
 * Kroma Prisma Engine (v1.1) — Multi-Format Campaign Pack Generator
 * Genera a partir de 1 solo brief un pack coherente de hasta 5 formatos reales:
 *   - IG Feed 4:5 (1080×1350)
 *   - IG Story / WA Status 9:16 (1080×1920)
 *   - IG Square 1:1 (1080×1080)
 *   - Banner Web / TV 16:9 (1920×1080) — solver horizontal dedicado (nunca estirado)
 *   - Flyer A5 Imprimible (1050×1485)
 */

import { join } from "node:path";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, QAReport, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { analyzePhotoSaliency, smartCropPhoto } from "../image/photoIntelligence.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { autoRepairScene } from "../qa/visualQaCritic.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { buildSwissPosterPromo } from "./archetypes.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";
import { buildSmartAdaptedPhotoPoster } from "./photoSmartArchetype.ts";

export interface CampaignPackInput {
  brand: BrandDNA;
  kicker: string;
  headline: string;
  subheadline: string;
  schedule: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  photoPath?: string;
  logoSvgPath?: string;
  formats?: CanvasFormatId[];
  workDir: string;
}

export interface CampaignPackItem {
  format: CanvasFormatId;
  label: string;
  scene: SceneGraph;
  qaReport: QAReport;
}

export const DEFAULT_CAMPAIGN_FORMATS: CanvasFormatId[] = [
  "ig_post_portrait",
  "ig_story",
  "ig_post_square",
  "landscape_banner",
  "flyer_a5",
];

const FORMAT_LABELS: Record<CanvasFormatId, string> = {
  ig_post_portrait: "Instagram Feed 4:5 (1080×1350)",
  ig_story: "Instagram Story / WhatsApp 9:16 (1080×1920)",
  wa_status: "WhatsApp Status 9:16 (1080×1920)",
  ig_post_square: "Instagram Square 1:1 (1080×1080)",
  landscape_banner: "Banner Web / TV 16:9 (1920×1080)",
  flyer_a5: "Flyer Imprimible A5 (1050×1485)",
  menu_letter: "Menú Carta (816×1056)",
  menu_a4: "Menú A4 (794×1123)",
};

/**
 * Solver horizontal dedicado para Banner 16:9 (1920×1080):
 * Split arquitectónico 52% foto smart-cropped izquierda + 48% panel editorial derecho.
 */
export function buildLandscapeBannerScene(params: CampaignPackInput): SceneGraph {
  const profile = FORMAT_PROFILES.landscape_banner;
  const { width, height, safeZone } = profile;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  // Fondo editorial oscuro profundo derivado del tono primario de la marca
  const primLch = hexToOklch(brand.palette.primary);
  const panelBg = oklchToHex({ l: 0.16, c: Math.min(0.035, primLch.c * 0.4), h: primLch.h });
  const badgeBg = oklchToHex({
    l: Math.min(0.42, Math.max(0.28, primLch.l)),
    c: Math.min(0.16, Math.max(0.08, primLch.c)),
    h: primLch.h,
  });
  const textLight = ensureReadableForeground("#faf9f5", panelBg, 75).color;
  const textMuted = ensureReadableForeground("#d4cfc6", panelBg, 55).color;
  const accentText = ensureReadableForeground(brand.palette.secondary, panelBg, 60).color;
  const badgeText = ensureReadableForeground("#faf9f5", badgeBg, 75).color;

  const splitX = Math.round(width * 0.50);
  const rightX = splitX + 72;
  const rightW = width - rightX - safeZone.right;
  const nodes: SceneNode[] = [];

  // 1. Mitad izquierda: fotografía smart-cropped exacta al 50% (960×1080) o bloque gráfico
  if (params.photoPath) {
    const saliency = analyzePhotoSaliency(params.photoPath);
    const cropPath = join(params.workDir, `${brand.brandId}_landscape_left_smartcrop.jpg`);
    smartCropPhoto({
      sourcePath: params.photoPath,
      outPath: cropPath,
      targetWidth: splitX,
      targetHeight: height,
      focalPoint: saliency.focalPoint,
      harmonizeHex: brand.palette.primary,
      harmonizeStrength: 0.06,
    });
    nodes.push({
      id: "banner_photo",
      type: "image",
      role: "product_photo",
      priority: 1,
      zIndex: 1,
      locked: true,
      assetId: "banner_photo",
      src: cropPath,
      fit: "cover",
      focalPoint: saliency.focalPoint,
      rect: { x: 0, y: 0, w: splitX, h: height },
    });
    // Sutil viñeta en el borde derecho de la foto para fundir con el panel
    nodes.push({
      id: "banner_photo_feather",
      type: "shape",
      role: "scrim",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: splitX - 180, y: 0, w: 180, h: height },
      gradient: {
        kind: "linear",
        angleDeg: 90,
        stops: [
          { offset: 0, color: panelBg, opacity: 0 },
          { offset: 1, color: panelBg, opacity: 0.96 },
        ],
      },
    });
  } else {
    nodes.push({
      id: "banner_left_block",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 1,
      shape: "rect",
      rect: { x: 0, y: 0, w: splitX, h: height },
      fill: badgeBg,
    });
  }

  // Línea vertical dorada/acento divisoria
  nodes.push({
    id: "banner_divider",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "line",
    rect: { x: splitX, y: safeZone.top, w: 2, h: height - safeZone.top - safeZone.bottom },
    fill: accentText,
    opacity: 0.45,
  });

  // 2. Cabecera derecha: Marca + Kicker
  nodes.push(
    fitTextNode({
      id: "banner_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      rect: { x: rightX, y: safeZone.top + 8, w: Math.round(rightW * 0.58), h: 36 },
      text: brand.name.toUpperCase(),
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 28,
        minFontSize: 20,
        maxFontSize: 32,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: textLight,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "banner_kicker",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 10,
      rect: { x: rightX + Math.round(rightW * 0.60), y: safeZone.top + 10, w: Math.round(rightW * 0.40), h: 32 },
      text: params.kicker.toUpperCase(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: accentText,
        align: "right",
        maxLines: 1,
      },
    }).node
  );

  // 3. Headline monumental
  nodes.push(
    fitTextNode({
      id: "banner_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: rightX, y: 200, w: rightW, h: 250 },
      text: params.headline,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 96,
        minFontSize: 56,
        maxFontSize: 108,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.04,
        letterSpacingEm: -0.02,
        color: textLight,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // 4. Subheadline editorial
  nodes.push(
    fitTextNode({
      id: "banner_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 10,
      rect: { x: rightX, y: 472, w: rightW, h: 86 },
      text: params.subheadline,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 28,
        minFontSize: 20,
        maxFontSize: 30,
        fontWeight: 400,
        lineHeight: 1.35,
        letterSpacingEm: 0.01,
        color: textMuted,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // 5. Bloque de precio dual ($ + Bs. BCV)
  const priceBoxY = 612;
  const priceBoxW = 350;
  const priceBoxH = 176;
  nodes.push({
    id: "banner_price_box",
    type: "shape",
    role: "decoration",
    priority: 3,
    zIndex: 8,
    shape: "rect",
    rect: { x: rightX, y: priceBoxY, w: priceBoxW, h: priceBoxH },
    fill: badgeBg,
    radius: 0,
  });

  nodes.push(
    fitTextNode({
      id: "banner_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 11,
      effectiveBgColor: badgeBg,
      rect: { x: rightX + 24, y: priceBoxY + 24, w: priceBoxW - 48, h: 84 },
      text: dual.usdText,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 74,
        minFontSize: 48,
        maxFontSize: 80,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: badgeText,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "banner_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 11,
      effectiveBgColor: badgeBg,
      rect: { x: rightX + 24, y: priceBoxY + 118, w: priceBoxW - 48, h: 36 },
      text: dual.bsText,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.04,
        color: badgeText,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  // Horario al lado del precio
  nodes.push(
    fitTextNode({
      id: "banner_schedule_label",
      type: "text",
      role: "kicker",
      priority: 3,
      zIndex: 10,
      rect: { x: rightX + priceBoxW + 40, y: priceBoxY + 26, w: rightW - priceBoxW - 40, h: 28 },
      text: "HORARIO & SEDE",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: accentText,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "banner_schedule_val",
      type: "text",
      role: "body",
      priority: 3,
      zIndex: 10,
      rect: { x: rightX + priceBoxW + 40, y: priceBoxY + 64, w: rightW - priceBoxW - 40, h: 96 },
      text: params.schedule,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 600,
        lineHeight: 1.32,
        letterSpacingEm: 0,
        color: textLight,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // 6. Pie de página + Sello BCV
  const footerY = height - safeZone.bottom - 38;
  nodes.push({
    id: "banner_footer_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    rect: { x: rightX, y: footerY - 22, w: rightW, h: 1 },
    fill: textMuted,
    opacity: 0.3,
  });

  nodes.push(
    fitTextNode({
      id: "banner_contact",
      type: "text",
      role: "footer",
      priority: 3,
      zIndex: 10,
      rect: { x: rightX, y: footerY, w: Math.round(rightW * 0.52), h: 32 },
      text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.city ?? ""}`.trim(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: textLight,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "banner_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 10,
      rect: { x: rightX + Math.round(rightW * 0.54), y: footerY, w: Math.round(rightW * 0.46), h: 32 },
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 19,
        fontWeight: 500,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: textMuted,
        align: "right",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_banner16x9_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "campaign_landscape_banner_16x9",
    format: "landscape_banner",
    polarity: "dark",
    seed: 1109,
    artboard: {
      width,
      height,
      backgroundColor: panelBg,
      safeZone,
      grid: { kind: "12col", columns: 12, rows: 6, gutter: 24, margin: safeZone },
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
 * Construye el Campaign Pack completo en múltiples formatos desde un solo brief.
 */
export function buildCampaignPack(input: CampaignPackInput): CampaignPackItem[] {
  const formats = input.formats ?? DEFAULT_CAMPAIGN_FORMATS;
  const items: CampaignPackItem[] = [];

  for (const format of formats) {
    let rawScene: SceneGraph;

    if (format === "landscape_banner") {
      rawScene = buildLandscapeBannerScene(input);
    } else if (input.photoPath) {
      rawScene = buildSmartAdaptedPhotoPoster({
        brand: input.brand,
        rawPhotoPath: input.photoPath,
        logoSvgPath: input.logoSvgPath,
        format,
        kicker: input.kicker,
        headline: input.headline,
        subheadline: input.subheadline,
        priceUsd: input.priceUsd,
        bcvRate: input.bcvRate,
        bcvDate: input.bcvDate,
        workDir: input.workDir,
      }).scene;
    } else {
      rawScene = buildSwissPosterPromo({
        brand: input.brand,
        format,
        kicker: input.kicker,
        heroStat: `$${input.priceUsd}`,
        headline: input.headline,
        body: input.subheadline,
        priceUsd: input.priceUsd,
        bcvRate: input.bcvRate,
        bcvDate: input.bcvDate,
        schedule: input.schedule,
      });
    }

    const repaired = autoRepairScene(rawScene, 2);
    items.push({
      format,
      label: FORMAT_LABELS[format],
      scene: repaired.scene,
      qaReport: repaired.report,
    });
  }

  return items;
}
