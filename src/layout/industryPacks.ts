/**
 * Kroma Prisma Engine (v1.8) — Industry-Specialized Commercial Packs
 * Usa los módulos componibles de `modularGrammar.ts` + QR Vectoriales con identidad de marca:
 *  1. Inmobiliaria (Ficha de Propiedad con m², Hab, Baños, Puestos + QR WhatsApp directo)
 *  2. Clínica / Salud (Estética limpia confiable + checklist de servicios + precio BCV + QR cita)
 *  3. Moda / Retail Lookbook (Editorial Split + Tallas disponibles + Precio dual BCV + QR catálogo)
 */

import { join } from "node:path";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { analyzePhotoSaliency, smartCropPhoto } from "../image/photoIntelligence.ts";
import { formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";
import {
  createEditorialHeaderModule,
  createQrFooterModule,
  createSpecStripModule,
} from "./modularGrammar.ts";

/** 1. PACK INMOBILIARIA: Ficha de Propiedad con Specs + QR WhatsApp */
export function buildRealEstatePropertyCard(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  operationTag: string; // ej. "EN VENTA" | "ALQUILER"
  propertyTitle: string;
  locationLine: string;
  specs: { areaM2: string; beds: string; baths: string; parking: string };
  priceUsd: number;
  qrWhatsappUrl: string;
  rawPhotoPath: string;
  workDir: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;

  const primLch = hexToOklch(brand.palette.primary);
  const paperBg = "#f8f7f4";
  const ink = ensureReadableForeground("#14171a", paperBg, 88).color;
  const muted = ensureReadableForeground("#5a6068", paperBg, 54).color;
  const accent = ensureReadableForeground(brand.palette.primary, paperBg, 58).color;
  const stripBg = oklchToHex({ l: 0.935, c: 0.012, h: primLch.h });
  const badgeBg = oklchToHex({ l: Math.min(0.38, primLch.l), c: Math.min(0.14, primLch.c), h: primLch.h });
  const badgeFg = ensureReadableForeground("#ffffff", badgeBg, 78).color;

  const photoH = 510;
  const photoY = safeZone.top + 56;
  const sal = analyzePhotoSaliency(params.rawPhotoPath);
  const cropPath = join(params.workDir, `${brand.brandId}_realestate_hero.jpg`);
  smartCropPhoto({
    sourcePath: params.rawPhotoPath,
    outPath: cropPath,
    targetWidth: innerW,
    targetHeight: photoH,
    focalPoint: sal.focalPoint,
  });

  const formattedUsd = `$${params.priceUsd.toLocaleString("es-VE")}`;

  const nodes: SceneNode[] = [
    ...createEditorialHeaderModule({
      idPrefix: "re_hdr",
      brand,
      kicker: params.operationTag,
      x: safeZone.left,
      y: safeZone.top,
      w: innerW,
      titleColor: ink,
      kickerColor: accent,
    }),

    // Fotografía arquitectónica enmarcada
    {
      id: "re_hero_photo",
      type: "image",
      role: "product_photo",
      priority: 2,
      zIndex: 4,
      assetId: "re_hero_photo",
      src: cropPath,
      fit: "cover",
      focalPoint: sal.focalPoint,
      radius: 12,
      rect: { x: safeZone.left, y: photoY, w: innerW, h: photoH },
    },

    // Pill "EN VENTA" sobre esquina superior izquierda de la foto
    {
      id: "re_op_pill_bg",
      type: "shape",
      role: "decoration",
      priority: 3,
      zIndex: 8,
      shape: "rect",
      rect: { x: safeZone.left + 22, y: photoY + 22, w: 176, h: 42 },
      fill: badgeBg,
      radius: 6,
    },
    fitTextNode({
      id: "re_op_pill_txt",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 10,
      effectiveBgColor: badgeBg,
      rect: { x: safeZone.left + 28, y: photoY + 30, w: 164, h: 26 },
      text: params.operationTag.toUpperCase(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: badgeFg,
        align: "center",
        maxLines: 1,
      },
    }).node,

    // Título + Precio USD en la misma banda editorial
    fitTextNode({
      id: "re_title",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left, y: photoY + photoH + 34, w: Math.round(innerW * 0.62), h: 96 },
      text: params.propertyTitle,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 44,
        minFontSize: 30,
        maxFontSize: 48,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: -0.015,
        color: ink,
        align: "left",
        maxLines: 2,
      },
    }).node,
    fitTextNode({
      id: "re_price",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left + Math.round(innerW * 0.64), y: photoY + photoH + 34, w: Math.round(innerW * 0.36), h: 64 },
      text: formattedUsd,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 52,
        minFontSize: 34,
        maxFontSize: 58,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: accent,
        align: "right",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "re_loc",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: photoY + photoH + 140, w: innerW, h: 32 },
      text: params.locationLine,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacingEm: 0.01,
        color: muted,
        align: "left",
        maxLines: 1,
      },
    }).node,

    // Grilla Modular de Especificaciones (m², Hab, Baños, Puestos)
    ...createSpecStripModule({
      idPrefix: "re_spec",
      items: [
        { value: params.specs.areaM2, label: "Área" },
        { value: params.specs.beds, label: "Habitaciones" },
        { value: params.specs.baths, label: "Baños" },
        { value: params.specs.parking, label: "Puestos" },
      ],
      x: safeZone.left,
      y: photoY + photoH + 196,
      w: innerW,
      h: 104,
      bgColor: stripBg,
      valueColor: ink,
      labelColor: muted,
      dividerColor: muted,
    }),

    // Pie con QR Vectorial Escaneable de WhatsApp
    ...createQrFooterModule({
      idPrefix: "re_qr_foot",
      brand,
      qrPayload: params.qrWhatsappUrl,
      qrCtaTitle: "ESCANEA PARA AGENDAR VISITA",
      qrCtaSub: `${brand.contact.whatsapp ?? ""}  ·  ${brand.contact.instagram ?? ""}`.trim(),
      x: safeZone.left,
      y: height - safeZone.bottom - 116,
      w: innerW,
      qrSize: 112,
      fgColor: ink,
      mutedColor: muted,
      accentColor: accent,
    }),
  ];

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_realestate_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "industry_real_estate_card",
    format,
    polarity: "light",
    seed: 1801,
    artboard: {
      width,
      height,
      backgroundColor: paperBg,
      safeZone,
      grid: { kind: "12col", columns: 12, rows: 12, gutter: 20, margin: safeZone },
    },
    nodes,
    metadata: { createdAt: new Date().toISOString() },
  };
}

/** 2. PACK CLÍNICA / SALUD: Limpio, confiable, checklist + precio dual BCV + QR citas */
export function buildHealthcarePromoPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  specialtyTag: string;
  headline: string;
  subheadline: string;
  benefits: string[];
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  qrBookingUrl: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const primLch = hexToOklch(brand.palette.primary);
  const bg = "#f4f8f8";
  const cardBg = "#ffffff";
  const ink = ensureReadableForeground("#102226", bg, 88).color;
  const muted = ensureReadableForeground("#4a6066", bg, 54).color;
  const accent = ensureReadableForeground(brand.palette.primary, bg, 58).color;
  const priceBoxBg = oklchToHex({ l: Math.min(0.36, primLch.l), c: Math.min(0.12, primLch.c), h: primLch.h });
  const priceBoxFg = ensureReadableForeground("#ffffff", priceBoxBg, 80).color;

  const nodes: SceneNode[] = [
    // Barra superior de color clínico
    {
      id: "hc_top_accent",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: 0, y: 0, w: width, h: 14 },
      fill: priceBoxBg,
    },
    ...createEditorialHeaderModule({
      idPrefix: "hc_hdr",
      brand,
      kicker: params.specialtyTag,
      x: safeZone.left,
      y: safeZone.top + 8,
      w: innerW,
      titleColor: ink,
      kickerColor: accent,
    }),

    fitTextNode({
      id: "hc_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left, y: 176, w: innerW, h: 176 },
      text: params.headline,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 72,
        minFontSize: 44,
        maxFontSize: 80,
        fontWeight: 700,
        lineHeight: 1.06,
        letterSpacingEm: -0.02,
        color: ink,
        align: "left",
        maxLines: 2,
      },
    }).node,

    fitTextNode({
      id: "hc_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: 372, w: innerW, h: 76 },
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
        maxLines: 2,
      },
    }).node,

    // Tarjeta limpia de beneficios incluidos
    {
      id: "hc_card",
      type: "shape",
      role: "decoration",
      priority: 2,
      zIndex: 4,
      shape: "rect",
      rect: { x: safeZone.left, y: 484, w: innerW, h: 356 },
      fill: cardBg,
      stroke: "#d5e2e4",
      strokeWidth: 1.5,
      radius: 16,
    },
    fitTextNode({
      id: "hc_inc_label",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      effectiveBgColor: cardBg,
      rect: { x: safeZone.left + 40, y: 518, w: innerW - 80, h: 28 },
      text: "LA CONSULTA INCLUYE",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 17,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: accent,
        align: "left",
        maxLines: 1,
      },
    }).node,
  ];

  // Checklist de beneficios
  let by = 568;
  for (let i = 0; i < Math.min(4, params.benefits.length); i++) {
    nodes.push(
      fitTextNode({
        id: `hc_ben_${i}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 10,
        effectiveBgColor: cardBg,
        rect: { x: safeZone.left + 40, y: by, w: innerW - 80, h: 46 },
        text: `✓   ${params.benefits[i]!}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 24,
          minFontSize: 18,
          maxFontSize: 26,
          fontWeight: 600,
          lineHeight: 1.25,
          letterSpacingEm: 0,
          color: ink,
          align: "left",
          maxLines: 1,
        },
      }).node
    );
    by += 64;
  }

  // Banda de Precio Dual BCV
  nodes.push(
    {
      id: "hc_price_banner",
      type: "shape",
      role: "decoration",
      priority: 3,
      zIndex: 6,
      shape: "rect",
      rect: { x: safeZone.left, y: 882, w: innerW, h: 132 },
      fill: priceBoxBg,
      radius: 14,
    },
    fitTextNode({
      id: "hc_price_lbl",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      effectiveBgColor: priceBoxBg,
      rect: { x: safeZone.left + 40, y: 924, w: Math.round(innerW * 0.45), h: 48 },
      text: "TARIFA PROMOCIONAL",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.14,
        color: priceBoxFg,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "hc_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      effectiveBgColor: priceBoxBg,
      rect: { x: safeZone.left + Math.round(innerW * 0.50), y: 898, w: Math.round(innerW * 0.45), h: 66 },
      text: dual.usdText,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 60,
        minFontSize: 40,
        maxFontSize: 66,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: priceBoxFg,
        align: "right",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "hc_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 10,
      effectiveBgColor: priceBoxBg,
      rect: { x: safeZone.left + Math.round(innerW * 0.50), y: 970, w: Math.round(innerW * 0.45), h: 28 },
      text: dual.bsText,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: priceBoxFg,
        align: "right",
        maxLines: 1,
      },
    }).node,
    ...createQrFooterModule({
      idPrefix: "hc_qr_foot",
      brand,
      qrPayload: params.qrBookingUrl,
      qrCtaTitle: "ESCANEA Y AGENDA TU CITA",
      qrCtaSub: `${brand.contact.whatsapp ?? ""}  ·  ${brand.contact.instagram ?? ""}`.trim(),
      x: safeZone.left,
      y: height - safeZone.bottom - 116,
      w: innerW,
      qrSize: 112,
      fgColor: ink,
      mutedColor: muted,
      accentColor: accent,
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    })
  );

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_healthcare_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "industry_healthcare_promo",
    format,
    polarity: "light",
    seed: 1802,
    artboard: {
      width,
      height,
      backgroundColor: bg,
      safeZone,
      grid: { kind: "12col", columns: 12, rows: 12, gutter: 20, margin: safeZone },
    },
    nodes,
    metadata: {
      createdAt: new Date().toISOString(),
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    },
  };
}

/** 3. PACK MODA / RETAIL LOOKBOOK: Editorial Split + Tallas + Precio Dual BCV + QR Catálogo */
export function buildFashionLookbookPoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  seasonTag: string;
  garmentName: string;
  fabricNote: string;
  sizes: string[]; // ej. ["S", "M", "L", "XL"]
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  qrCatalogUrl: string;
  rawPhotoPath: string;
  workDir: string;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const bg = "#faf7f2";
  const ink = "#151412";
  const muted = "#625c53";
  const accent = ensureReadableForeground(brand.palette.primary, bg, 55).color;

  // Split asimétrico: foto vertical elegante izquierda (56%) + ficha editorial derecha (44%)
  const photoW = Math.round(innerW * 0.54);
  const photoH = 820;
  const photoY = safeZone.top + 60;
  const rightX = safeZone.left + photoW + 38;
  const rightW = innerW - photoW - 38;

  const sal = analyzePhotoSaliency(params.rawPhotoPath);
  const cropPath = join(params.workDir, `${brand.brandId}_fashion_look.jpg`);
  smartCropPhoto({
    sourcePath: params.rawPhotoPath,
    outPath: cropPath,
    targetWidth: photoW,
    targetHeight: photoH,
    focalPoint: sal.focalPoint,
  });

  const nodes: SceneNode[] = [
    ...createEditorialHeaderModule({
      idPrefix: "fa_hdr",
      brand,
      kicker: params.seasonTag,
      x: safeZone.left,
      y: safeZone.top,
      w: innerW,
      titleColor: ink,
      kickerColor: accent,
    }),

    {
      id: "fa_photo",
      type: "image",
      role: "product_photo",
      priority: 2,
      zIndex: 4,
      assetId: "fa_photo",
      src: cropPath,
      fit: "cover",
      focalPoint: sal.focalPoint,
      rect: { x: safeZone.left, y: photoY, w: photoW, h: photoH },
    },

    fitTextNode({
      id: "fa_garment",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: rightX, y: photoY + 40, w: rightW, h: 210 },
      text: params.garmentName,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 56,
        minFontSize: 36,
        maxFontSize: 64,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.06,
        letterSpacingEm: -0.02,
        color: ink,
        align: "left",
        maxLines: 3,
      },
    }).node,

    fitTextNode({
      id: "fa_fabric",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 10,
      rect: { x: rightX, y: photoY + 276, w: rightW, h: 120 },
      text: params.fabricNote,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 21,
        minFontSize: 16,
        maxFontSize: 23,
        fontWeight: 400,
        lineHeight: 1.42,
        letterSpacingEm: 0,
        color: muted,
        align: "left",
        maxLines: 4,
      },
    }).node,

    fitTextNode({
      id: "fa_sizes_lbl",
      type: "text",
      role: "kicker",
      priority: 3,
      zIndex: 10,
      rect: { x: rightX, y: photoY + 432, w: rightW, h: 26 },
      text: "TALLAS DISPONIBLES",
      style: {
        fontFamily: "Noto Sans",
        fontSize: 14,
        minFontSize: 11,
        maxFontSize: 16,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: accent,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "fa_sizes_val",
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 10,
      rect: { x: rightX, y: photoY + 468, w: rightW, h: 42 },
      text: params.sizes.join("  ·  "),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.08,
        color: ink,
        align: "left",
        maxLines: 1,
      },
    }).node,

    // Precio dual editorial
    {
      id: "fa_price_rule",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      rect: { x: rightX, y: photoY + 564, w: rightW, h: 1.5 },
      fill: ink,
      opacity: 0.25,
    },
    fitTextNode({
      id: "fa_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 10,
      rect: { x: rightX, y: photoY + 592, w: rightW, h: 82 },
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
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: "fa_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 10,
      rect: { x: rightX, y: photoY + 682, w: rightW, h: 34 },
      text: dual.bsText,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.03,
        color: muted,
        align: "left",
        maxLines: 1,
      },
    }).node,

    ...createQrFooterModule({
      idPrefix: "fa_qr_foot",
      brand,
      qrPayload: params.qrCatalogUrl,
      qrCtaTitle: "ESCANEA PARA COMPRAR POR WHATSAPP",
      qrCtaSub: `Envíos nacionales  ·  ${brand.contact.instagram ?? ""}`.trim(),
      x: safeZone.left,
      y: height - safeZone.bottom - 116,
      w: innerW,
      qrSize: 112,
      fgColor: ink,
      mutedColor: muted,
      accentColor: accent,
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    }),
  ];

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_fashion_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "industry_fashion_lookbook",
    format,
    polarity: "light",
    seed: 1803,
    artboard: {
      width,
      height,
      backgroundColor: bg,
      safeZone,
      grid: { kind: "12col", columns: 12, rows: 12, gutter: 20, margin: safeZone },
    },
    nodes,
    metadata: {
      createdAt: new Date().toISOString(),
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    },
  };
}
