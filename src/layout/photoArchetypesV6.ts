/**
 * Kroma Render Core (KRC) — Multi-Format Photo + Logo Styles (v0.6)
 *   P9.  photo_billboard_16x9         — 1920×1080 (Apple / Porsche Widescreen Split)
 *   P10. photo_magazine_cover_a5      — 1050×1485 (Vogue / Harper's Bazaar Editorial Cover)
 *   P11. photo_duotone_bluenote_1x1   — 1080×1080 (Reid Miles Blue Note / Spotify Duotone)
 *   P12. photo_polaroid_collage_1x1   — 1080×1080 (Aimé Leon Dore / Jacquemus Lookbook)
 *   P13. photo_diagonal_cut_story     — 1080×1920 (Puma / Red Bull Diagonal Cut 9:16)
 *   P14. photo_swiss_circle_1x1       — 1080×1080 (Müller-Brockmann Circular Mask + Grid)
 */

import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { loadVectorLogoInline } from "../image/assetLoader.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/* ============================================================================
 * P9. 16:9 WIDESCREEN BILLBOARD SPLIT (Porsche / Apple — 1920×1080)
 * ============================================================================ */
export function buildPhotoBillboard16x9(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  kicker: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  priceLabel: string;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "landscape_banner";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1920 x 1080

  const obsidian = "#0b0c0e";
  const alabaster = "#f6f5f0";
  const gold = "#d4af37";
  const splitX = Math.round(width * 0.44); // 44% panel tipográfico / 56% foto widescreen
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Fotografía widescreen a sangre en la mitad derecha (56%)
  nodes.push({
    id: "bb_photo",
    type: "image",
    role: "product_photo",
    priority: 1,
    zIndex: 2,
    locked: true,
    assetId: "porsche",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.55 },
    rect: { x: splitX, y: 0, w: width - splitX, h: height },
  });

  // Gradiente sutil de transición entre el panel obsidian y la foto
  nodes.push({
    id: "bb_edge_fade",
    type: "shape",
    role: "scrim",
    priority: 1,
    zIndex: 3,
    shape: "rect",
    rect: { x: splitX, y: 0, w: 180, h: height },
    gradient: {
      kind: "linear",
      angleDeg: 90,
      stops: [
        { offset: 0, color: obsidian, opacity: 0.95 },
        { offset: 1, color: obsidian, opacity: 0 },
      ],
    },
  });

  // Lockup Porsche: Escudo vectorial + Wordmark espaciado (escala de valla 16:9)
  const panelW = splitX - safeZone.left - 44;
  nodes.push({
    id: "bb_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 56, 74, alabaster, "left"),
    aspectRatio: 56 / 74,
    rect: { x: safeZone.left, y: safeZone.top, w: 56, h: 74 },
  });
  nodes.push(
    fitTextNode({
      id: "bb_logo_wordmark",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: "PORSCHE",
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left + 76, y: safeZone.top + 22, w: 280, h: 30 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.36,
        color: alabaster,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bb_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: 244, w: panelW, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.22,
        color: gold,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular monumental con aislamiento arquitectónico
  nodes.push(
    fitTextNode({
      id: "bb_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: 294, w: panelW, h: 250 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 96,
        minFontSize: 64,
        maxFontSize: 104,
        fontWeight: 800,
        lineHeight: 0.96,
        letterSpacingEm: -0.03,
        color: alabaster,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bb_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: 564, w: panelW, h: 90 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 400,
        lineHeight: 1.45,
        letterSpacingEm: 0,
        color: "#c8c6be",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // Regla fina dorada + Precio / Reserva
  nodes.push({
    id: "bb_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 8,
    shape: "line",
    stroke: gold,
    strokeWidth: 1.5,
    rect: { x: safeZone.left, y: 710, w: panelW * 0.72, h: 1.5 },
  });

  nodes.push(
    fitTextNode({
      id: "bb_price_lbl",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.priceLabel.toUpperCase(),
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: 742, w: panelW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: "#a8a69e",
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bb_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${dual.usdText}  ·  ${dual.bsText}`,
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: 774, w: panelW, h: 58 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 44,
        minFontSize: 30,
        maxFontSize: 48,
        fontWeight: 700,
        lineHeight: 1.05,
        letterSpacingEm: -0.02,
        color: alabaster,
        align: "left",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer
  const footY = height - safeZone.bottom - 26;
  nodes.push(
    fitTextNode({
      id: "bb_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: footY, w: panelW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: "#a8a69e",
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `billboard16x9_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_billboard_16x9",
    format,
    polarity: "dark",
    seed: 601,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: obsidian, paperGrain: 0.02 },
    grid: { kind: "golden", columns: 12, rows: 6, gutter: 24, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.6.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P10. VOGUE / HIGH-FASHION MAGAZINE COVER (Format: flyer_a5 1050×1485)
 * ============================================================================ */
export function buildPhotoMagazineCoverA5(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  issueLine: string;
  leftTeaser: string;
  rightTeaser: string;
  mainFeature: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "flyer_a5";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1050 x 1485
  const innerW = width - safeZone.left - safeZone.right;

  const ink = "#100f0e";
  const cream = "#faf7f0";
  const champagne = "#f0d49a";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Fotografía editorial full-bleed
  nodes.push({
    id: "mag_photo",
    type: "image",
    role: "product_photo",
    priority: 1,
    zIndex: 1,
    locked: true,
    assetId: "fashion",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.3 },
    rect: { x: 0, y: 0, w: width, h: height },
  });

  // Scrim vertical editorial continuo (oscurece arriba para el masthead y abajo para el feature)
  nodes.push({
    id: "mag_scrim",
    type: "shape",
    role: "scrim",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    rect: { x: 0, y: 0, w: width, h: height },
    gradient: {
      kind: "linear",
      angleDeg: 180,
      stops: [
        { offset: 0, color: ink, opacity: 0.68 },
        { offset: 0.26, color: ink, opacity: 0.14 },
        { offset: 0.54, color: ink, opacity: 0.18 },
        { offset: 0.8, color: ink, opacity: 0.78 },
        { offset: 1, color: ink, opacity: 0.94 },
      ],
    },
  });

  // Línea de edición superior
  nodes.push(
    fitTextNode({
      id: "mag_issue",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.issueLine.toUpperCase(),
      effectiveBgColor: ink,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: cream,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Logo Masthead monumental (ZARA blanco centrado ópticamente sin padding fantasma)
  nodes.push({
    id: "mag_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 340, 114, cream, "center"),
    aspectRatio: 340 / 114,
    rect: { x: width * 0.5 - 170, y: safeZone.top + 38, w: 340, h: 114 },
  });

  // Cover-lines flanqueando izquierda y derecha (técnica Vogue)
  nodes.push(
    fitTextNode({
      id: "mag_left_teaser",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.leftTeaser.toUpperCase(),
      effectiveBgColor: ink,
      rect: { x: safeZone.left, y: 690, w: 280, h: 120 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 21,
        minFontSize: 16,
        maxFontSize: 22,
        fontWeight: 700,
        lineHeight: 1.32,
        letterSpacingEm: 0.08,
        color: cream,
        align: "left",
        uppercase: true,
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mag_right_teaser",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.rightTeaser,
      effectiveBgColor: ink,
      rect: { x: width - safeZone.right - 290, y: 690, w: 290, h: 120 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 30,
        minFontSize: 22,
        maxFontSize: 32,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.15,
        letterSpacingEm: 0.01,
        color: champagne,
        align: "right",
        maxLines: 3,
      },
    }).node
  );

  // Titular principal inferior + Bloque de precio editorial
  const featY = height - safeZone.bottom - 295;
  nodes.push(
    fitTextNode({
      id: "mag_feature",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.mainFeature,
      effectiveBgColor: ink,
      rect: { x: safeZone.left, y: featY, w: innerW, h: 175 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 82,
        minFontSize: 54,
        maxFontSize: 88,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 0.98,
        letterSpacingEm: -0.01,
        color: cream,
        align: "center",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mag_price",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `COLECCIÓN DESDE ${dual.usdText}  ·  ${dual.bsText}`,
      effectiveBgColor: ink,
      rect: { x: safeZone.left, y: featY + 198, w: innerW, h: 34 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: champagne,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mag_foot",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: ink,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 28, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacingEm: 0.05,
        color: "#d4cfc5",
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `mag_a5_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_magazine_cover_a5",
    format,
    polarity: "dark",
    seed: 602,
    artboard: { width, height, bleedPx: 24, safeZone, backgroundColor: ink, paperGrain: 0.024 },
    grid: { kind: "golden", columns: 3, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.6.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P11. BLUE NOTE / SPOTIFY DUOTONE SQUARE (Format: ig_post_square 1080×1080)
 * ============================================================================ */
export function buildPhotoDuotoneBlueNoteSquare(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  catalogNum: string;
  headline: string;
  artistLine: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_square";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1080 x 1080
  const innerW = width - safeZone.left - safeZone.right;

  const deepBlue = "#0e1d54";
  const hotCoral = "#ff5b36";
  const cream = "#f7f3e8";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Fotografía recortada en el bloque superior derecho (64% ancho × 64% alto) con DUOTONE REAL!
  const photoX = safeZone.left + Math.round(innerW * 0.34);
  const photoW = width - photoX;
  const photoH = 650;
  nodes.push({
    id: "bn_photo_duotone",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 3,
    locked: true,
    assetId: "concert",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.4 },
    duotone: { dark: deepBlue, light: hotCoral },
    rect: { x: photoX, y: 0, w: photoW, h: photoH },
  });

  // Columna izquierda en azul profundo Blue Note con Logo Spotify + número de catálogo
  nodes.push({
    id: "bn_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 54, 54, cream),
    aspectRatio: 1,
    rect: { x: safeZone.left, y: safeZone.top, w: 54, h: 54 },
  });

  nodes.push(
    fitTextNode({
      id: "bn_cat_num",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.catalogNum.toUpperCase(),
      effectiveBgColor: deepBlue,
      rect: { x: safeZone.left, y: safeZone.top + 88, w: photoX - safeZone.left - 24, h: 50 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.4,
        letterSpacingEm: 0.14,
        color: hotCoral,
        align: "left",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  // Banda tipográfica monumental Reid Miles en la base (asimetria + ritmo jazz)
  const lowerY = photoH + 34;
  nodes.push(
    fitTextNode({
      id: "bn_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: deepBlue,
      rect: { x: safeZone.left, y: lowerY, w: innerW * 0.66, h: 185 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 94,
        minFontSize: 60,
        maxFontSize: 100,
        fontWeight: 900,
        lineHeight: 0.9,
        letterSpacingEm: -0.02,
        color: cream,
        align: "left",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bn_artist",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.artistLine,
      effectiveBgColor: deepBlue,
      rect: { x: safeZone.left, y: lowerY + 194, w: innerW * 0.64, h: 32 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: "#cbd5e1",
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  // Bloque de precio en coral vivo abajo a la derecha
  const pW = 280;
  const pH = 148;
  const pX = width - safeZone.right - pW;
  const pY = lowerY + 14;
  nodes.push({
    id: "bn_pbox",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: "#c93818",
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "bn_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: "#c93818",
      rect: { x: pX + 18, y: pY + 22, w: pW - 36, h: 68 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 68,
        minFontSize: 44,
        maxFontSize: 72,
        fontWeight: 900,
        lineHeight: 0.98,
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
      id: "bn_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: "#c93818",
      rect: { x: pX + 18, y: pY + 98, w: pW - 36, h: 26 },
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
  nodes.push(
    fitTextNode({
      id: "bn_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: deepBlue,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 22, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: "#9db4e8",
        align: "right",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `duotone_1x1_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_duotone_bluenote_1x1",
    format,
    polarity: "dark",
    seed: 603,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: deepBlue, paperGrain: 0.036 },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 6, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.6.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P12. POLAROID COLLAGE LOOKBOOK (Format: ig_post_square 1080×1080 — ALD / Jacquemus)
 * ============================================================================ */
export function buildPhotoPolaroidCollageSquare(params: {
  brand: BrandDNA;
  photoLeftPath: string;
  photoRightPath: string;
  logoSvgPath: string;
  headline: string;
  caption: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_square";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1080 x 1080
  const innerW = width - safeZone.left - safeZone.right;

  const linen = "#f2ebe0";
  const forest = "#173326";
  const white = "#ffffff";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Cabecera limpia con Logo SVG + título
  nodes.push({
    id: "pol_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 50, 50, forest),
    aspectRatio: 1,
    rect: { x: safeZone.left, y: safeZone.top, w: 50, h: 50 },
  });
  nodes.push(
    fitTextNode({
      id: "pol_brand",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.name}  ·  LOOKBOOK`.toUpperCase(),
      effectiveBgColor: linen,
      rect: { x: safeZone.left + 68, y: safeZone.top + 14, w: innerW - 68, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.18,
        color: forest,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Polaroid Izquierda (rotada -4°)
  const p1X = 112;
  const p1Y = 196;
  const pW = 420;
  const pH = 490;
  nodes.push({
    id: "pol_frame_1",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 4,
    rotationDeg: -4,
    shape: "rect",
    fill: white,
    stroke: "#d8d0c2",
    strokeWidth: 1.5,
    hardShadow: { dx: 8, dy: 10, color: "#cfc6b6" },
    rect: { x: p1X, y: p1Y, w: pW, h: pH },
  });
  nodes.push({
    id: "pol_img_1",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 5,
    locked: true,
    rotationDeg: -4,
    assetId: "coffee_1",
    src: params.photoLeftPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: p1X + 20, y: p1Y + 20, w: pW - 40, h: pH - 110 },
  });

  // Polaroid Derecha (rotada +3.5°, ligeramente más baja, superpuesta con intención)
  const p2X = 532;
  const p2Y = 236;
  nodes.push({
    id: "pol_frame_2",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 6,
    rotationDeg: 3.5,
    shape: "rect",
    fill: white,
    stroke: "#d8d0c2",
    strokeWidth: 1.5,
    hardShadow: { dx: 8, dy: 10, color: "#cfc6b6" },
    rect: { x: p2X, y: p2Y, w: pW, h: pH },
  });
  nodes.push({
    id: "pol_img_2",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 7,
    locked: true,
    rotationDeg: 3.5,
    assetId: "coffee_2",
    src: params.photoRightPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: p2X + 20, y: p2Y + 20, w: pW - 40, h: pH - 110 },
  });

  // Bloque tipográfico inferior cálido
  const lowerY = 776;
  nodes.push(
    fitTextNode({
      id: "pol_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: linen,
      rect: { x: safeZone.left, y: lowerY, w: innerW * 0.66, h: 74 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 58,
        minFontSize: 40,
        maxFontSize: 62,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.04,
        letterSpacingEm: -0.01,
        color: forest,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "pol_cap",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.caption,
      effectiveBgColor: linen,
      rect: { x: safeZone.left, y: lowerY + 78, w: innerW * 0.66, h: 48 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 19,
        minFontSize: 15,
        maxFontSize: 20,
        fontWeight: 400,
        lineHeight: 1.38,
        letterSpacingEm: 0,
        color: "#435249",
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "pol_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: linen,
      rect: { x: safeZone.left + innerW * 0.68, y: lowerY + 6, w: innerW * 0.32, h: 64 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 58,
        minFontSize: 40,
        maxFontSize: 62,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.01,
        color: forest,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "pol_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: linen,
      rect: { x: safeZone.left + innerW * 0.68, y: lowerY + 74, w: innerW * 0.32, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: "#435249",
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer
  nodes.push(
    fitTextNode({
      id: "pol_foot",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: linen,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 24, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: "#435249",
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `polaroid_1x1_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_polaroid_collage_1x1",
    format,
    polarity: "light",
    seed: 604,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: linen, paperGrain: 0.032 },
    grid: { kind: "golden", columns: 2, rows: 6, gutter: 24, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.6.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P13. DIAGONAL CUT SPORT STORY (Format: ig_story 1080×1920 — Puma / Red Bull)
 * ============================================================================ */
export function buildPhotoDiagonalCutStory(params: {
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
  const format: CanvasFormatId = "ig_story";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1080 x 1920 (top=210, bottom=250)
  const innerW = width - safeZone.left - safeZone.right;

  const obsidian = "#111216";
  const raceRed = "#d92128";
  const white = "#f7f8fa";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Fotografía recortada con corte diagonal afilado en la mitad superior
  nodes.push({
    id: "diag_photo",
    type: "image",
    role: "product_photo",
    priority: 1,
    zIndex: 2,
    locked: true,
    assetId: "runner_diag",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.4 },
    clipPathData: `M 0 0 L ${width} 0 L ${width} 940 L 0 1120 Z`,
    rect: { x: 0, y: 0, w: width, h: 1120 },
  });

  // Scrim superior suave para el logo Puma dentro de safeZone.top
  nodes.push({
    id: "diag_top_scrim",
    type: "shape",
    role: "scrim",
    priority: 1,
    zIndex: 3,
    shape: "rect",
    rect: { x: 0, y: 0, w: width, h: 380 },
    gradient: {
      kind: "linear",
      angleDeg: 180,
      stops: [
        { offset: 0, color: obsidian, opacity: 0.72 },
        { offset: 1, color: obsidian, opacity: 0 },
      ],
    },
  });

  // Barra diagonal roja afilada siguiendo el corte exacto de la foto
  nodes.push({
    id: "diag_red_slash",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "path",
    fill: raceRed,
    rect: { x: 0, y: 924, w: width, h: 224 },
    pathData: `M 0 1106 L ${width} 926 L ${width} 958 L 0 1138 Z`,
  });

  // Logo Puma blanco ópticamente normalizado y alineado con el kicker
  nodes.push({
    id: "diag_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 88, 48, white, "left"),
    aspectRatio: 88 / 48,
    rect: { x: safeZone.left, y: safeZone.top, w: 88, h: 48 },
  });
  nodes.push(
    fitTextNode({
      id: "diag_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left + innerW * 0.35, y: safeZone.top + 16, w: innerW * 0.65, h: 24 },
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

  // Bloque inferior de impacto sobre obsidian (y=1170..1670)
  const textY = 1170;
  nodes.push(
    fitTextNode({
      id: "diag_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: textY, w: innerW, h: 205 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 108,
        minFontSize: 68,
        maxFontSize: 114,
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
      id: "diag_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: textY + 216, w: innerW * 0.56, h: 90 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 500,
        lineHeight: 1.45,
        letterSpacingEm: 0,
        color: "#d1d5db",
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // Bloque de precio rojo
  const pW = 300;
  const pH = 144;
  const pX = width - safeZone.right - pW;
  const pY = textY + 212;
  nodes.push({
    id: "diag_pbox",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: raceRed,
    rect: { x: pX, y: pY, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "diag_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: raceRed,
      rect: { x: pX + 18, y: pY + 20, w: pW - 36, h: 68 },
      style: {
        fontFamily: "Nimbus Sans Narrow",
        fontSize: 68,
        minFontSize: 44,
        maxFontSize: 72,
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
      id: "diag_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: raceRed,
      rect: { x: pX + 18, y: pY + 96, w: pW - 36, h: 24 },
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

  // Footer dentro del safeZone inferior (y < 1670)
  const footY = height - safeZone.bottom - 42;
  nodes.push(
    fitTextNode({
      id: "diag_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: obsidian,
      rect: { x: safeZone.left, y: footY, w: innerW, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: "#d1d5db",
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `diag_story_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_diagonal_cut_story",
    format,
    polarity: "dark",
    seed: 605,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: obsidian, paperGrain: 0.025 },
    grid: { kind: "swiss_asymmetric", columns: 4, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.6.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P14. SWISS CIRCULAR PHOTO GRID (Format: ig_post_square 1080×1080 — Müller-Brockmann)
 * ============================================================================ */
export function buildPhotoSwissCircleSquare(params: {
  brand: BrandDNA;
  photoPath: string;
  kicker: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_square";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1080 x 1080
  const innerW = width - safeZone.left - safeZone.right;

  const paper = "#f3efe6";
  const ink = "#121212";
  const vermilion = "#c22b16";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Grilla suiza 4×4 visible muy sutil
  const cell = innerW / 4;
  for (let i = 0; i <= 4; i++) {
    nodes.push({
      id: `sw_gv_${i}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 1,
      shape: "line",
      stroke: ink,
      strokeWidth: 0.7,
      opacity: 0.14,
      rect: { x: safeZone.left + i * cell, y: safeZone.top, w: 0, h: innerW },
    });
    nodes.push({
      id: `sw_gh_${i}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 1,
      shape: "line",
      stroke: ink,
      strokeWidth: 0.7,
      opacity: 0.14,
      rect: { x: safeZone.left, y: safeZone.top + i * cell, w: innerW, h: 0.7 },
    });
  }

  // Fotografía de vino recortada en círculo perfecto anclado a la grilla suiza (cuadrante superior derecho)
  const discD = Math.round(cell * 2.15);
  const discX = width - safeZone.right - discD;
  const discY = safeZone.top + 48;
  const r = discD * 0.5;
  const cx = discX + r;
  const cy = discY + r;
  const circlePath = `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${discD} 0 a ${r} ${r} 0 1 0 ${-discD} 0 Z`;

  nodes.push({
    id: "sw_photo_circle",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 4,
    locked: true,
    assetId: "wine",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    clipPathData: circlePath,
    rect: { x: discX, y: discY, w: discD, h: discD },
  });

  // Acento geométrico vermilion (pequeño disco sólido contrapesando la izquierda)
  nodes.push({
    id: "sw_red_dot",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "circle",
    fill: vermilion,
    rect: { x: safeZone.left, y: safeZone.top + 82, w: 72, h: 72 },
  });

  // Marca y kicker
  nodes.push(
    fitTextNode({
      id: "sw_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.5, h: 28 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 800,
        lineHeight: 1.0,
        letterSpacingEm: 0.08,
        color: ink,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "sw_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: paper,
      rect: { x: safeZone.left + innerW * 0.5, y: safeZone.top + 2, w: innerW * 0.5, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: 0.12,
        color: vermilion,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular asimétrico en la columna izquierda
  nodes.push(
    fitTextNode({
      id: "sw_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: safeZone.top + 210, w: cell * 1.85, h: 270 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 76,
        minFontSize: 48,
        maxFontSize: 82,
        fontWeight: 900,
        lineHeight: 0.94,
        letterSpacingEm: -0.035,
        color: ink,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // Banda inferior suiza (regla negra + descripción + precio)
  const lowerY = safeZone.top + cell * 2.68;
  nodes.push({
    id: "sw_hrule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 8,
    shape: "rect",
    fill: ink,
    rect: { x: safeZone.left, y: lowerY, w: innerW, h: 4 },
  });

  nodes.push(
    fitTextNode({
      id: "sw_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: lowerY + 26, w: innerW * 0.58, h: 86 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 24,
        fontWeight: 500,
        lineHeight: 1.35,
        letterSpacingEm: 0,
        color: ink,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "sw_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: paper,
      rect: { x: safeZone.left + innerW * 0.62, y: lowerY + 18, w: innerW * 0.38, h: 72 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 68,
        minFontSize: 44,
        maxFontSize: 72,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.03,
        color: vermilion,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "sw_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: paper,
      rect: { x: safeZone.left + innerW * 0.62, y: lowerY + 94, w: innerW * 0.38, h: 26 },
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
  nodes.push(
    fitTextNode({
      id: "sw_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 24, w: innerW * 0.52, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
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
      id: "sw_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: paper,
      rect: { x: safeZone.left + innerW * 0.54, y: height - safeZone.bottom - 24, w: innerW * 0.46, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: vermilion,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `swiss_circle_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_swiss_circle_1x1",
    format,
    polarity: "light",
    seed: 606,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: paper, paperGrain: 0.032 },
    grid: { kind: "modular", columns: 4, rows: 4, gutter: 0, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.6.0",
      createdAt: new Date().toISOString(),
    },
  };
}
