/**
 * Kroma Render Core (KRC) — Studio-Grade Graphic Archetypes (v0.2)
 * 4 lenguajes visuales genuinamente humanos y distintos — CERO estética "SaaS IA":
 *   1. swiss_poster_promo       — Estilo Internacional Suizo (Müller-Brockmann)
 *   2. editorial_paper_menu     — Menú Editorial Impreso (Serif + Dotted Leaders)
 *   3. luxury_editorial_arch    — Editorial Lujo / Estética (Arco + >50% espacio negativo)
 *   4. neobrutalist_cafe_poster — Afiche Retro-Moderno / Neo-Brutalista (Sombras duras + Starburst)
 */

import { ensureReadableForeground } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type {
  CanvasFormatId,
  MenuItemData,
  SceneGraph,
  SceneNode,
} from "../contracts/scene.ts";
import { buildBcvStamp, formatDualPrice, formatMenuItemsBcv } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import {
  buildArchPath,
  buildFourPointStarPath,
  buildStarburstPath,
} from "../vectors/vectorSynthesizer.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/* ============================================================================
 * 1. SWISS INTERNATIONAL POSTER (Josef Müller-Brockmann)
 * ============================================================================ */
export function buildSwissPosterPromo(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  kicker: string;
  heroStat: string; // ej. "2×1" o "40%"
  headline: string;
  body: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  schedule: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  // Paleta derivada 100% de la marca del cliente (sin colores Kroma)
  const paper = params.brand.palette.neutralLight;
  const ink = params.brand.palette.neutralDark;
  const vermilion = "#c22b16"; // Vermilion suizo profundo para contraste APCA > 60 con blanco papel
  const onPrimary = "#faf7f2";
  const onPaper = ensureReadableForeground(ink, paper, 75, 7.0).color;
  const onInk = ensureReadableForeground(paper, ink, 75, 7.0).color;
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  // División áurea vertical: ~61.8% bloque superior / ~38.2% bloque inferior
  const splitY = Math.round(height * 0.59);
  const gridColW = innerW / 6;
  const nodes: SceneNode[] = [];

  // Bloque rojo/primario superior asimétrico
  nodes.push({
    id: "swiss_top_block",
    type: "shape",
    role: "background",
    priority: 1,
    zIndex: 1,
    shape: "rect",
    fill: vermilion,
    rect: { x: 0, y: 0, w: width, h: splitY },
  });

  // Banda negra técnica inferior (footer estructural)
  const footerBandH = 164;
  nodes.push({
    id: "swiss_bottom_band",
    type: "shape",
    role: "background",
    priority: 1,
    zIndex: 1,
    shape: "rect",
    fill: ink,
    rect: { x: 0, y: height - footerBandH, w: width, h: footerBandH },
  });

  // Líneas de grilla suiza sutiles (construcción matemática visible)
  for (let c = 0; c <= 6; c++) {
    const gx = safeZone.left + c * gridColW;
    nodes.push({
      id: `swiss_grid_v_${c}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      shape: "line",
      stroke: onPrimary,
      strokeWidth: 0.75,
      opacity: 0.16,
      rect: { x: gx, y: safeZone.top, w: 0, h: splitY - safeZone.top },
    });
  }

  // Cabecera técnica suiza (flush-left + flush-right mono)
  nodes.push(
    fitTextNode({
      id: "swiss_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: vermilion,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.58, h: 32 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.08,
        color: onPrimary,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "swiss_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: vermilion,
      rect: {
        x: safeZone.left + innerW * 0.6,
        y: safeZone.top + 3,
        w: innerW * 0.4,
        h: 28,
      },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: onPrimary,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Regla horizontal fuerte
  nodes.push({
    id: "swiss_rule_top",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 8,
    shape: "line",
    stroke: onPrimary,
    strokeWidth: 2,
    rect: { x: safeZone.left, y: safeZone.top + 48, w: innerW, h: 2 },
  });

  // HERO STAT GIGANTE (escala extrema — marca del diseño suizo)
  nodes.push(
    fitTextNode({
      id: "swiss_hero_stat",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      text: params.heroStat,
      effectiveBgColor: vermilion,
      rect: { x: safeZone.left - 6, y: safeZone.top + 88, w: innerW * 0.72, h: 300 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 245,
        minFontSize: 150,
        maxFontSize: 260,
        fontWeight: 900,
        lineHeight: 0.88,
        letterSpacingEm: -0.055,
        color: onPrimary,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  // Círculo geométrico negro con precio dual rotado (posicionado limpiamente en el bloque rojo, locked)
  const sealSize = 248;
  const sealX = width - safeZone.right - sealSize;
  const sealY = safeZone.top + 132;
  nodes.push({
    id: "swiss_price_seal",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 14,
    locked: true,
    shape: "circle",
    fill: ink,
    stroke: paper,
    strokeWidth: 4,
    rect: { x: sealX, y: sealY, w: sealSize, h: sealSize },
  });

  nodes.push(
    fitTextNode({
      id: "swiss_seal_label",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 15,
      locked: true,
      rotationDeg: -7,
      text: "SOLO POR",
      effectiveBgColor: ink,
      rect: { x: sealX + 24, y: sealY + 48, w: sealSize - 48, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: params.brand.palette.accent,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "swiss_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 15,
      locked: true,
      rotationDeg: -7,
      text: dual.usdText,
      effectiveBgColor: ink,
      rect: { x: sealX + 18, y: sealY + 80, w: sealSize - 36, h: 76 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 72,
        minFontSize: 44,
        maxFontSize: 76,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.03,
        color: onInk,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "swiss_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 15,
      locked: true,
      rotationDeg: -7,
      text: dual.bsText,
      effectiveBgColor: ink,
      rect: { x: sealX + 22, y: sealY + 166, w: sealSize - 44, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: onInk,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Subtítulo fuerte dentro del bloque rojo (ancho completo inferior del bloque)
  nodes.push(
    fitTextNode({
      id: "swiss_headline",
      type: "text",
      role: "subheadline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: vermilion,
      rect: { x: safeZone.left, y: splitY - 196, w: innerW * 0.82, h: 156 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 54,
        minFontSize: 36,
        maxFontSize: 58,
        fontWeight: 800,
        lineHeight: 1.06,
        letterSpacingEm: -0.025,
        color: onPrimary,
        align: "left",
        maxLines: 3,
      },
    }).node
  );

  // ZONA DE PAPEL INFERIOR — 2 columnas suizas asimétricas (2 cols horario / 4 cols descripción)
  const lowerY = splitY + 52;
  nodes.push(
    fitTextNode({
      id: "swiss_schedule_label",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      text: "HORARIO & CONDICIONES",
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: lowerY, w: gridColW * 2.2, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: vermilion,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "swiss_schedule",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      text: params.schedule,
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: lowerY + 34, w: gridColW * 2.1, h: 120 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 24,
        minFontSize: 17,
        maxFontSize: 25,
        fontWeight: 700,
        lineHeight: 1.24,
        letterSpacingEm: -0.01,
        color: onPaper,
        align: "left",
        maxLines: 4,
      },
    }).node
  );

  // Divisor vertical entre columnas
  nodes.push({
    id: "swiss_col_divider",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 8,
    shape: "line",
    stroke: ink,
    strokeWidth: 1.5,
    rect: { x: safeZone.left + gridColW * 2.35, y: lowerY, w: 0, h: 205 },
  });

  nodes.push(
    fitTextNode({
      id: "swiss_body",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      text: params.body,
      effectiveBgColor: paper,
      rect: {
        x: safeZone.left + gridColW * 2.6,
        y: lowerY + 26,
        w: gridColW * 3.4,
        h: 175,
      },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 24,
        minFontSize: 18,
        maxFontSize: 26,
        fontWeight: 400,
        lineHeight: 1.36,
        letterSpacingEm: 0,
        color: onPaper,
        align: "left",
        maxLines: 5,
      },
    }).node
  );

  // Banda negra inferior: contacto y BCV (locked en sus coordenadas exactas)
  const bandTextY = height - footerBandH + 40;
  nodes.push(
    fitTextNode({
      id: "swiss_footer_contact",
      type: "text",
      role: "footer",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: ink,
      rect: { x: safeZone.left, y: bandTextY, w: innerW * 0.56, h: 32 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 21,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.01,
        color: onInk,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "swiss_footer_city",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: (params.brand.contact.address ?? params.brand.contact.city ?? "").toUpperCase(),
      effectiveBgColor: ink,
      rect: { x: safeZone.left, y: bandTextY + 42, w: innerW * 0.56, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacingEm: 0.08,
        color: "#b8b3a8",
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "swiss_bcv_stamp",
      type: "text",
      role: "bcv_stamp",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: ink,
      rect: { x: safeZone.left + innerW * 0.58, y: bandTextY + 18, w: innerW * 0.42, h: 30 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: params.brand.palette.accent,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `swiss_${params.brand.brandId}_${params.seed ?? 1}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "swiss_poster_promo",
    format,
    polarity: "light",
    seed: params.seed ?? 1,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: paper,
      paperGrain: 0.032,
    },
    grid: { kind: "12col", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.2.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 2. EDITORIAL PAPER MENU (Alta Cocina — Serif + Dotted Leaders, Cero Cards)
 * ============================================================================ */
export function buildEditorialPaperMenu(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  sectionTitle: string;
  subtitle: string;
  items: MenuItemData[];
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const paper = params.brand.palette.neutralLight;
  const ink = params.brand.palette.neutralDark;
  const accent = params.brand.palette.primary;
  const secondary = params.brand.palette.secondary;
  const onPaper = ensureReadableForeground(ink, paper, 80, 9.0).color;
  const muted = ensureReadableForeground(secondary, paper, 60, 4.6).color;

  const nodes: SceneNode[] = [];

  // Marco editorial doble (imprenta fina)
  const frameInset = 40;
  nodes.push({
    id: "editorial_frame_outer",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: "none",
    stroke: ink,
    strokeWidth: 1.8,
    rect: {
      x: frameInset,
      y: frameInset,
      w: width - frameInset * 2,
      h: height - frameInset * 2,
    },
  });
  nodes.push({
    id: "editorial_frame_inner",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    fill: "none",
    stroke: accent,
    strokeWidth: 0.9,
    opacity: 0.7,
    rect: {
      x: frameInset + 11,
      y: frameInset + 11,
      w: width - (frameInset + 11) * 2,
      h: height - (frameInset + 11) * 2,
    },
  });

  // Ornamento central superior (✦)
  nodes.push({
    id: "editorial_star_top",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "path",
    fill: accent,
    rect: { x: width * 0.5 - 12, y: safeZone.top, w: 24, h: 24 },
    pathData: buildFourPointStarPath(width * 0.5, safeZone.top + 12, 12),
  });

  // Cabecera tipográfica centrada clásica
  nodes.push(
    fitTextNode({
      id: "editorial_brand_kicker",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: `${params.brand.name}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: paper,
      rect: { x: safeZone.left + 20, y: safeZone.top + 38, w: innerW - 40, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.2,
        color: accent,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "editorial_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      text: params.sectionTitle,
      effectiveBgColor: paper,
      rect: { x: safeZone.left + 20, y: safeZone.top + 74, w: innerW - 40, h: 92 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 72,
        minFontSize: 48,
        maxFontSize: 78,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.05,
        letterSpacingEm: -0.015,
        color: onPaper,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "editorial_subtitle",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      text: params.subtitle,
      effectiveBgColor: paper,
      rect: { x: safeZone.left + 70, y: safeZone.top + 174, w: innerW - 140, h: 36 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 21,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.3,
        letterSpacingEm: 0.01,
        color: muted,
        align: "center",
        maxLines: 2,
      },
    }).node
  );

  // Regla doble bajo el masthead
  const ruleY = safeZone.top + 230;
  nodes.push({
    id: "editorial_rule_1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "line",
    stroke: ink,
    strokeWidth: 1.4,
    rect: { x: safeZone.left + 28, y: ruleY, w: innerW - 56, h: 1.4 },
  });
  nodes.push({
    id: "editorial_rule_2",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "line",
    stroke: ink,
    strokeWidth: 0.6,
    rect: { x: safeZone.left + 28, y: ruleY + 5, w: innerW - 56, h: 0.6 },
  });

  // Lista editorial SIN tarjetas: Serif + Dotted Leaders + Precios tabulares
  const formatted = formatMenuItemsBcv(params.items, params.bcvRate, "exact_2dec");
  const listStartY = ruleY + 46;
  const listMarginX = safeZone.left + 28;
  const listW = innerW - 56;
  const footerY = height - safeZone.bottom - 94;
  const availH = footerY - listStartY - 24;
  const rowStep = Math.min(138, Math.floor(availH / Math.max(1, formatted.length)));

  formatted.forEach((item, idx) => {
    const ry = listStartY + idx * rowStep;
    const numLabel = String(idx + 1).padStart(2, "0");

    // Número de índice editorial
    nodes.push(
      fitTextNode({
        id: `ed_idx_${idx}`,
        type: "text",
        role: "kicker",
        priority: 3,
        zIndex: 10,
        text: numLabel,
        effectiveBgColor: paper,
        rect: { x: listMarginX, y: ry + 4, w: 40, h: 28 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 15,
          minFontSize: 13,
          maxFontSize: 16,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.05,
          color: accent,
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    // Nombre del plato en Serif
    const nameX = listMarginX + 46;
    const priceW = 195;
    const nameW = listW - 46 - priceW - 24;
    nodes.push(
      fitTextNode({
        id: `ed_name_${idx}`,
        type: "text",
        role: "body",
        priority: 5,
        zIndex: 12,
        text: item.name,
        effectiveBgColor: paper,
        rect: { x: nameX, y: ry, w: nameW, h: 36 },
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 30,
          minFontSize: 22,
          maxFontSize: 32,
          fontWeight: 700,
          lineHeight: 1.12,
          letterSpacingEm: -0.005,
          color: onPaper,
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    // Dotted leader entre el nombre y el precio
    nodes.push({
      id: `ed_leader_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      stroke: accent,
      strokeWidth: 1.4,
      strokeDasharray: "2 8",
      opacity: 0.5,
      rect: { x: nameX, y: ry + 42, w: listW - 46, h: 1.4 },
    });

    // Descripción culinaria
    if (item.description) {
      nodes.push(
        fitTextNode({
          id: `ed_desc_${idx}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 12,
          text: item.description,
          effectiveBgColor: paper,
          rect: { x: nameX, y: ry + 52, w: nameW + 10, h: 48 },
          style: {
            fontFamily: "Noto Serif",
            fontSize: 17,
            minFontSize: 14,
            maxFontSize: 18,
            fontWeight: 400,
            lineHeight: 1.35,
            letterSpacingEm: 0,
            color: muted,
            align: "left",
            maxLines: 2,
          },
        }).node
      );
    }

    // Precio USD principal
    nodes.push(
      fitTextNode({
        id: `ed_usd_${idx}`,
        type: "text",
        role: "price_primary",
        priority: 5,
        zIndex: 12,
        text: item.formatted.usdText,
        effectiveBgColor: paper,
        rect: { x: listMarginX + listW - priceW, y: ry - 2, w: priceW, h: 38 },
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 33,
          minFontSize: 24,
          maxFontSize: 35,
          fontWeight: 700,
          lineHeight: 1.05,
          letterSpacingEm: 0,
          color: accent,
          align: "right",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );

    // Precio Bs. secundario en Mono
    nodes.push(
      fitTextNode({
        id: `ed_bs_${idx}`,
        type: "text",
        role: "price_secondary",
        priority: 4,
        zIndex: 12,
        text: item.formatted.bsText,
        effectiveBgColor: paper,
        rect: { x: listMarginX + listW - priceW, y: ry + 52, w: priceW, h: 24 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 15,
          minFontSize: 13,
          maxFontSize: 16,
          fontWeight: 600,
          lineHeight: 1.15,
          letterSpacingEm: 0,
          color: muted,
          align: "right",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );
  });

  // Colofón inferior (pie de imprenta)
  nodes.push({
    id: "editorial_footer_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 6,
    shape: "line",
    stroke: ink,
    strokeWidth: 1,
    opacity: 0.45,
    rect: { x: listMarginX, y: footerY, w: listW, h: 1 },
  });

  nodes.push(
    fitTextNode({
      id: "editorial_footer_left",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: paper,
      rect: { x: listMarginX, y: footerY + 24, w: listW * 0.54, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 13,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: onPaper,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "editorial_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: paper,
      rect: { x: listMarginX + listW * 0.56, y: footerY + 24, w: listW * 0.44, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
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
    sceneId: `editorial_${params.brand.brandId}_${params.seed ?? 2}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "editorial_paper_menu",
    format,
    polarity: "light",
    seed: params.seed ?? 2,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: paper,
      paperGrain: 0.036,
    },
    grid: { kind: "modular", columns: 1, rows: 8, gutter: 18, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.2.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 3. LUXURY EDITORIAL ARCH (Estética / Spa / Alta Moda — >50% Espacio Negativo)
 * ============================================================================ */
export function buildLuxuryEditorialArch(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  seasonTag: string;
  headline: string;
  italicWord: string;
  services: MenuItemData[];
  bcvRate: number;
  bcvDate: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const alabaster = params.brand.palette.neutralLight;
  const charcoal = params.brand.palette.neutralDark;
  const gold = params.brand.palette.primary;
  const sage = params.brand.palette.secondary;
  const onAlabaster = ensureReadableForeground(charcoal, alabaster, 80, 9.0).color;
  const mutedText = ensureReadableForeground(sage, alabaster, 60, 4.6).color;

  const nodes: SceneNode[] = [];

  // Arco arquitectónico mediterráneo centrado-asimétrico con hairline dorada offset
  const archW = 640;
  const archH = 920;
  const archX = (width - archW) * 0.5;
  const archY = 175;
  nodes.push({
    id: "lux_arch_fill",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "path",
    fill: "#efe9de",
    rect: { x: archX, y: archY, w: archW, h: archH },
    pathData: buildArchPath(archX, archY, archW, archH),
  });
  nodes.push({
    id: "lux_arch_outline",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "path",
    fill: "none",
    stroke: gold,
    strokeWidth: 1.4,
    rect: { x: archX + 16, y: archY - 14, w: archW, h: archH },
    pathData: buildArchPath(archX + 16, archY - 14, archW, archH),
  });

  // Top brand wordmark ultra-espaciado (usa Noto Serif + Noto Sans Mono = 2 familias puras)
  nodes.push(
    fitTextNode({
      id: "lux_brand_top",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 13,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.34,
        color: onAlabaster,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Micro-tag de temporada dentro del vértice del arco
  nodes.push(
    fitTextNode({
      id: "lux_season",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      text: params.seasonTag.toUpperCase(),
      effectiveBgColor: "#efe9de",
      rect: { x: archX + 60, y: archY + 92, w: archW - 120, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.22,
        color: mutedText,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular editorial en 2 tiempos: Regular Serif + Italic Serif dramático
  nodes.push(
    fitTextNode({
      id: "lux_headline_1",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      text: params.headline,
      effectiveBgColor: "#efe9de",
      rect: { x: archX + 40, y: archY + 142, w: archW - 80, h: 88 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 74,
        minFontSize: 48,
        maxFontSize: 80,
        fontWeight: 300,
        lineHeight: 1.04,
        letterSpacingEm: -0.01,
        color: onAlabaster,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "lux_headline_2",
      type: "text",
      role: "subheadline",
      priority: 5,
      zIndex: 12,
      text: params.italicWord,
      effectiveBgColor: "#efe9de",
      rect: { x: archX + 40, y: archY + 230, w: archW - 80, h: 86 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 72,
        minFontSize: 46,
        maxFontSize: 78,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.04,
        letterSpacingEm: 0.01,
        color: ensureReadableForeground(gold, "#efe9de", 50, 3.2).color,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  // Estrella fina separadora
  nodes.push({
    id: "lux_star_mid",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 8,
    shape: "path",
    fill: gold,
    rect: { x: width * 0.5 - 9, y: archY + 344, w: 18, h: 18 },
    pathData: buildFourPointStarPath(width * 0.5, archY + 353, 9),
  });

  // Lista ultra-limpia de tratamientos dentro del arco (solo divisores hairline 0.7px)
  const formatted = formatMenuItemsBcv(params.services, params.bcvRate, "exact_2dec");
  const startY = archY + 404;
  const colX = archX + 58;
  const colW = archW - 116;
  const rowStep = 148;

  formatted.slice(0, 3).forEach((srv, idx) => {
    const ry = startY + idx * rowStep;
    if (idx > 0) {
      nodes.push({
        id: `lux_div_${idx}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 6,
        shape: "line",
        stroke: gold,
        strokeWidth: 0.8,
        opacity: 0.55,
        rect: { x: colX, y: ry - 20, w: colW, h: 0.8 },
      });
    }

    nodes.push(
      fitTextNode({
        id: `lux_srv_name_${idx}`,
        type: "text",
        role: "body",
        priority: 5,
        zIndex: 12,
        text: srv.name,
        effectiveBgColor: "#efe9de",
        rect: { x: colX, y: ry, w: colW - 155, h: 36 },
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 27,
          minFontSize: 20,
          maxFontSize: 29,
          fontWeight: 500,
          lineHeight: 1.15,
          letterSpacingEm: 0.01,
          color: onAlabaster,
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    if (srv.description) {
      nodes.push(
        fitTextNode({
          id: `lux_srv_desc_${idx}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 12,
          text: srv.description,
          effectiveBgColor: "#efe9de",
          rect: { x: colX, y: ry + 42, w: colW - 155, h: 52 },
          style: {
            fontFamily: "Noto Serif",
            fontSize: 16,
            minFontSize: 13,
            maxFontSize: 17,
            fontWeight: 400,
            lineHeight: 1.4,
            letterSpacingEm: 0.01,
            color: mutedText,
            align: "left",
            maxLines: 2,
          },
        }).node
      );
    }

    nodes.push(
      fitTextNode({
        id: `lux_srv_usd_${idx}`,
        type: "text",
        role: "price_primary",
        priority: 5,
        zIndex: 12,
        text: srv.formatted.usdText,
        effectiveBgColor: "#efe9de",
        rect: { x: colX + colW - 150, y: ry, w: 150, h: 36 },
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 30,
          minFontSize: 22,
          maxFontSize: 32,
          fontWeight: 500,
          lineHeight: 1.1,
          letterSpacingEm: 0,
          color: onAlabaster,
          align: "right",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );

    nodes.push(
      fitTextNode({
        id: `lux_srv_bs_${idx}`,
        type: "text",
        role: "price_secondary",
        priority: 4,
        zIndex: 12,
        text: srv.formatted.bsText,
        effectiveBgColor: "#efe9de",
        rect: { x: colX + colW - 150, y: ry + 44, w: 150, h: 24 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 13,
          minFontSize: 11,
          maxFontSize: 14,
          fontWeight: 500,
          lineHeight: 1.2,
          letterSpacingEm: 0.02,
          color: mutedText,
          align: "right",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );
  });

  // Footer minimalista fuera del arco
  const footerY = height - safeZone.bottom - 94;
  nodes.push(
    fitTextNode({
      id: "lux_cta",
      type: "text",
      role: "cta",
      priority: 4,
      zIndex: 12,
      text: `RESERVAS POR WHATSAPP  ·  ${params.brand.contact.whatsapp ?? ""}`.toUpperCase(),
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left, y: footerY, w: innerW, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.2,
        color: onAlabaster,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "lux_footer_meta",
      type: "text",
      role: "bcv_stamp",
      priority: 3,
      zIndex: 12,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: alabaster,
      rect: { x: safeZone.left, y: footerY + 38, w: innerW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: mutedText,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `luxury_${params.brand.brandId}_${params.seed ?? 3}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "luxury_editorial_arch",
    format,
    polarity: "light",
    seed: params.seed ?? 3,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: alabaster,
      paperGrain: 0.028,
    },
    grid: { kind: "golden", columns: 1, rows: 8, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.2.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * 4. NEO-BRUTALIST / RETRO-MODERNO CAFE POSTER (Sombras duras + Starburst)
 * ============================================================================ */
export function buildNeoBrutalistCafePoster(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  badgeTop: string;
  headline: string;
  subheadline: string;
  comboItems: string[];
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
  hours: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const forest = params.brand.palette.neutralDark; // #153226
  const cream = params.brand.palette.neutralLight; // #faf4e6
  const ochre = params.brand.palette.primary; // #f0b429
  const rust = "#a32914"; // Terracota-rojo profundo para contraste APCA > 65 con crema

  const onForest = ensureReadableForeground(cream, forest, 80, 9.0).color;
  const onCream = ensureReadableForeground(forest, cream, 80, 9.0).color;
  const onOchre = ensureReadableForeground(forest, ochre, 65, 6.0).color;
  const onRust = "#faf4e6";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");

  const nodes: SceneNode[] = [];

  // Marco grueso tipo afiche impreso
  nodes.push({
    id: "nb_frame",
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

  // Banda superior ocre con sombra dura offset (locked)
  nodes.push({
    id: "nb_top_ribbon",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 8,
    locked: true,
    shape: "rect",
    fill: ochre,
    stroke: forest,
    strokeWidth: 3,
    hardShadow: { dx: 7, dy: 7, color: "#0b1b14" },
    rect: { x: safeZone.left, y: safeZone.top, w: innerW, h: 64 },
  });

  nodes.push(
    fitTextNode({
      id: "nb_brand_left",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.brand.name.toUpperCase(),
      effectiveBgColor: ochre,
      rect: { x: safeZone.left + 24, y: safeZone.top + 18, w: innerW * 0.48, h: 30 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.04,
        color: onOchre,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "nb_badge_right",
      type: "text",
      role: "kicker",
      priority: 5,
      zIndex: 10,
      locked: true,
      text: params.badgeTop.toUpperCase(),
      effectiveBgColor: ochre,
      rect: { x: safeZone.left + innerW * 0.56, y: safeZone.top + 20, w: innerW * 0.44 - 24, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.08,
        color: onOchre,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Titular monumental retro-editorial en crema (URW Bookman + Noto Sans Mono = 2 familias puras)
  nodes.push(
    fitTextNode({
      id: "nb_headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: forest,
      rect: { x: safeZone.left, y: safeZone.top + 104, w: innerW, h: 220 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 94,
        minFontSize: 64,
        maxFontSize: 98,
        fontWeight: 700,
        lineHeight: 0.98,
        letterSpacingEm: -0.025,
        color: onForest,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "nb_subheadline",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: forest,
      rect: { x: safeZone.left, y: safeZone.top + 338, w: innerW * 0.72, h: 72 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 21,
        minFontSize: 17,
        maxFontSize: 22,
        fontWeight: 500,
        lineHeight: 1.38,
        letterSpacingEm: 0,
        color: ochre,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Tarjeta impresa estilo ticket crema con sombra dura negra + línea perforada
  const ticketY = safeZone.top + 452;
  const ticketH = 492;
  nodes.push({
    id: "nb_ticket_card",
    type: "shape",
    role: "menu_item",
    priority: 2,
    zIndex: 6,
    shape: "rect",
    fill: cream,
    stroke: "#0b1b14",
    strokeWidth: 3.5,
    hardShadow: { dx: 11, dy: 11, color: "#0b1b14" },
    rect: { x: safeZone.left, y: ticketY, w: innerW, h: ticketH },
  });

  // Cabecera del ticket
  nodes.push(
    fitTextNode({
      id: "nb_ticket_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      text: "INCLUYE EN EL COMBO",
      effectiveBgColor: cream,
      rect: { x: safeZone.left + 36, y: ticketY + 34, w: innerW * 0.6, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: rust,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Items del combo con viñetas cuadradas y tamaño tipográfico uniforme
  params.comboItems.slice(0, 4).forEach((item, idx) => {
    const iy = ticketY + 84 + idx * 80;
    nodes.push({
      id: `nb_bullet_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 10,
      shape: "rect",
      fill: idx % 2 === 0 ? rust : forest,
      rect: { x: safeZone.left + 36, y: iy + 8, w: 13, h: 13 },
    });
    nodes.push(
      fitTextNode({
        id: `nb_item_${idx}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 12,
        locked: true,
        text: item,
        effectiveBgColor: cream,
        rect: { x: safeZone.left + 66, y: iy, w: innerW * 0.56, h: 58 },
        style: {
          fontFamily: "URW Bookman",
          fontSize: 22,
          minFontSize: 21,
          maxFontSize: 22,
          fontWeight: 700,
          lineHeight: 1.28,
          letterSpacingEm: -0.01,
          color: onCream,
          align: "left",
          maxLines: 2,
        },
      }).node
    );
  });

  // Línea perforada de cupón dentro del ticket
  const perfY = ticketY + ticketH - 104;
  nodes.push({
    id: "nb_perforation",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 10,
    shape: "line",
    stroke: forest,
    strokeWidth: 2,
    strokeDasharray: "9 8",
    opacity: 0.55,
    rect: { x: safeZone.left + 32, y: perfY, w: innerW - 64, h: 2 },
  });

  nodes.push(
    fitTextNode({
      id: "nb_hours",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      text: params.hours,
      effectiveBgColor: cream,
      rect: { x: safeZone.left + 36, y: perfY + 26, w: innerW * 0.56, h: 44 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 14,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.25,
        letterSpacingEm: 0.02,
        color: onCream,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Sello starburst de precio (locked con su texto)
  const sbR = 138;
  const sbCx = width - safeZone.right - 138;
  const sbCy = ticketY + 194;
  nodes.push({
    id: "nb_starburst_bg",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 14,
    locked: true,
    shape: "path",
    fill: rust,
    stroke: "#0b1b14",
    strokeWidth: 3,
    rect: { x: sbCx - sbR, y: sbCy - sbR, w: sbR * 2, h: sbR * 2 },
    pathData: buildStarburstPath(sbCx, sbCy, sbR, sbR * 0.84, 18),
  });

  nodes.push(
    fitTextNode({
      id: "nb_price_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 15,
      locked: true,
      rotationDeg: -8,
      text: dual.usdText,
      effectiveBgColor: rust,
      rect: { x: sbCx - 104, y: sbCy - 50, w: 208, h: 72 },
      style: {
        fontFamily: "URW Bookman",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: onRust,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "nb_price_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 15,
      locked: true,
      rotationDeg: -8,
      text: dual.bsText,
      effectiveBgColor: rust,
      rect: { x: sbCx - 98, y: sbCy + 28, w: 196, h: 28 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 19,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: onRust,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Footer inferior en tinta forest
  const footerY = height - safeZone.bottom - 52;
  nodes.push(
    fitTextNode({
      id: "nb_footer_left",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`,
      effectiveBgColor: forest,
      rect: { x: safeZone.left, y: footerY, w: innerW * 0.54, h: 30 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: onForest,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "nb_bcv_stamp",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: forest,
      rect: { x: safeZone.left + innerW * 0.56, y: footerY, w: innerW * 0.44, h: 30 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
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
    sceneId: `neobrutal_${params.brand.brandId}_${params.seed ?? 4}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "neobrutalist_cafe_poster",
    format,
    polarity: "dark",
    seed: params.seed ?? 4,
    artboard: {
      width,
      height,
      bleedPx: 0,
      safeZone,
      backgroundColor: forest,
      paperGrain: 0.035,
    },
    grid: { kind: "swiss_asymmetric", columns: 6, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.2.0",
      createdAt: new Date().toISOString(),
    },
  };
}
