/**
 * Kroma Prisma Engine (v1.1) — Multi-Category 2-Column Editorial Menu Builder
 * Construye una carta impresa/digital con múltiples categorías (Entradas, Principales,
 * Coctelería, Postres) con balance automático en 2 columnas y precios duales $ / Bs. BCV.
 */

import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, MenuItemData, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

export interface MenuCategory {
  title: string;
  items: MenuItemData[];
}

export function buildMultiCategoryMenu(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  menuTitle: string;
  subtitle: string;
  categories: MenuCategory[];
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format = params.format ?? "flyer_a5";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = params.brand;

  const primLch = hexToOklch(brand.palette.primary);
  const paperBg = oklchToHex({ l: 0.972, c: 0.01, h: primLch.h });
  const ink = ensureReadableForeground("#141210", paperBg, 85).color;
  const muted = ensureReadableForeground("#575148", paperBg, 55).color;
  const accent = ensureReadableForeground(brand.palette.primary, paperBg, 55).color;

  const nodes: SceneNode[] = [];

  // Marco doble editorial fino
  nodes.push({
    id: "mc_frame_outer",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 1,
    shape: "rect",
    rect: { x: 26, y: 26, w: width - 52, h: height - 52 },
    stroke: ink,
    strokeWidth: 1.5,
  });
  nodes.push({
    id: "mc_frame_inner",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 1,
    shape: "rect",
    rect: { x: 34, y: 34, w: width - 68, h: height - 68 },
    stroke: accent,
    strokeWidth: 0.8,
    opacity: 0.55,
  });

  // Cabecera centrada
  nodes.push(
    fitTextNode({
      id: "mc_brand_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left, y: safeZone.top + 4, w: innerW, h: 28 },
      text: `${brand.name.toUpperCase()}  ·  ${(brand.contact.city ?? "").toUpperCase()}`,
      style: {
        fontFamily: "Noto Sans",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.18,
        color: accent,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mc_title",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 10,
      rect: { x: safeZone.left, y: safeZone.top + 38, w: innerW, h: 74 },
      text: params.menuTitle,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 58,
        minFontSize: 38,
        maxFontSize: 64,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.05,
        letterSpacingEm: -0.01,
        color: ink,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mc_subtitle",
      type: "text",
      role: "subheadline",
      priority: 3,
      zIndex: 10,
      rect: { x: safeZone.left, y: safeZone.top + 118, w: innerW, h: 30 },
      text: params.subtitle,
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 22,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.2,
        letterSpacingEm: 0.01,
        color: muted,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  const headerBottomY = safeZone.top + 166;
  nodes.push({
    id: "mc_header_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "line",
    rect: { x: safeZone.left, y: headerBottomY, w: innerW, h: 1.5 },
    fill: ink,
    opacity: 0.75,
  });

  // Balance automático de categorías en 2 columnas según peso (1 encabezado + N ítems)
  const leftCats: MenuCategory[] = [];
  const rightCats: MenuCategory[] = [];
  let leftWeight = 0;
  let rightWeight = 0;
  for (const cat of params.categories) {
    const w = 1.4 + cat.items.length;
    if (leftWeight <= rightWeight) {
      leftCats.push(cat);
      leftWeight += w;
    } else {
      rightCats.push(cat);
      rightWeight += w;
    }
  }

  const colGap = 48;
  const colW = Math.floor((innerW - colGap) / 2);
  const colStarts = [safeZone.left, safeZone.left + colW + colGap];
  const footerTopY = height - safeZone.bottom - 52;
  const contentTopY = headerBottomY + 34;
  const availH = footerTopY - contentTopY - 16;

  // Regla vertical central
  nodes.push({
    id: "mc_col_divider",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "line",
    rect: {
      x: safeZone.left + colW + Math.floor(colGap / 2),
      y: contentTopY,
      w: 1,
      h: availH,
    },
    fill: muted,
    opacity: 0.28,
  });

  let globalItemIdx = 0;
  const columns = [leftCats, rightCats];

  for (let c = 0; c < columns.length; c++) {
    const cats = columns[c]!;
    const colX = colStarts[c]!;
    // Calcular slot vertical disponible por ítem en esta columna
    const totalCatHeaders = cats.length;
    const totalItems = cats.reduce((acc, ct) => acc + ct.items.length, 0);
    const catHeaderH = 44;
    const catGap = 24;
    const itemsSpace = availH - totalCatHeaders * catHeaderH - Math.max(0, totalCatHeaders - 1) * catGap;
    const itemStep = Math.min(118, Math.max(82, Math.floor(itemsSpace / Math.max(1, totalItems))));

    let cursorY = contentTopY;

    for (let ci = 0; ci < cats.length; ci++) {
      const cat = cats[ci]!;
      // Encabezado de categoría
      nodes.push(
        fitTextNode({
          id: `mc_cat_${c}_${ci}`,
          type: "text",
          role: "kicker",
          priority: 4,
          zIndex: 10,
          rect: { x: colX, y: cursorY, w: colW, h: 28 },
          text: cat.title.toUpperCase(),
          style: {
            fontFamily: "Noto Sans",
            fontSize: 17,
            minFontSize: 13,
            maxFontSize: 19,
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacingEm: 0.16,
            color: accent,
            align: "left",
            maxLines: 1,
          },
        }).node
      );
      nodes.push({
        id: `mc_cat_rule_${c}_${ci}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 4,
        shape: "line",
        rect: { x: colX, y: cursorY + 32, w: colW, h: 1 },
        fill: accent,
        opacity: 0.45,
      });

      cursorY += catHeaderH;

      for (const item of cat.items) {
        globalItemIdx++;
        const dual = formatDualPrice(item.priceUsd, params.bcvRate, "exact_2dec");
        const priceColW = 122;
        const nameColW = colW - priceColW - 12;

        // Nombre del plato
        nodes.push(
          fitTextNode({
            id: `mc_item_name_${globalItemIdx}`,
            type: "text",
            role: "menu_item",
            priority: 4,
            zIndex: 10,
            rect: { x: colX, y: cursorY, w: nameColW, h: 30 },
            text: item.name,
            style: {
              fontFamily: "Noto Serif Display",
              fontSize: 22,
              minFontSize: 16,
              maxFontSize: 24,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacingEm: 0,
              color: ink,
              align: "left",
              maxLines: 1,
            },
          }).node
        );

        // Precio USD (sufijo numérico compatible con updateSceneBcvRate!)
        nodes.push(
          fitTextNode({
            id: `mc_price_usd_${globalItemIdx}`,
            type: "text",
            role: "price_primary",
            priority: 5,
            zIndex: 10,
            rect: { x: colX + colW - priceColW, y: cursorY, w: priceColW, h: 30 },
            text: dual.usdText,
            style: {
              fontFamily: "Noto Serif Display",
              fontSize: 24,
              minFontSize: 18,
              maxFontSize: 26,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacingEm: -0.01,
              color: accent,
              align: "right",
              maxLines: 1,
            },
          }).node
        );

        // Descripción corta
        if (item.description) {
          nodes.push(
            fitTextNode({
              id: `mc_item_desc_${globalItemIdx}`,
              type: "text",
              role: "body",
              priority: 3,
              zIndex: 10,
              rect: { x: colX, y: cursorY + 34, w: nameColW, h: 42 },
              text: item.description,
              style: {
                fontFamily: "Noto Sans",
                fontSize: 15,
                minFontSize: 12,
                maxFontSize: 17,
                fontWeight: 400,
                lineHeight: 1.3,
                letterSpacingEm: 0,
                color: muted,
                align: "left",
                maxLines: 2,
              },
            }).node
          );
        }

        // Precio en Bs. BCV (sufijo numérico emparejado con mc_price_usd_N)
        nodes.push(
          fitTextNode({
            id: `mc_price_bs_${globalItemIdx}`,
            type: "text",
            role: "price_secondary",
            priority: 4,
            zIndex: 10,
            rect: { x: colX + colW - priceColW, y: cursorY + 34, w: priceColW, h: 24 },
            text: dual.bsText,
            style: {
              fontFamily: "Noto Sans",
              fontSize: 14,
              minFontSize: 11,
              maxFontSize: 15,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacingEm: 0.01,
              color: muted,
              align: "right",
              maxLines: 1,
            },
          }).node
        );

        cursorY += itemStep;
      }

      cursorY += catGap;
    }
  }

  // Pie de página + Sello BCV
  nodes.push({
    id: "mc_footer_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "line",
    rect: { x: safeZone.left, y: footerTopY, w: innerW, h: 1 },
    fill: muted,
    opacity: 0.35,
  });

  nodes.push(
    fitTextNode({
      id: "mc_footer_contact",
      type: "text",
      role: "footer",
      priority: 3,
      zIndex: 10,
      rect: { x: safeZone.left, y: footerTopY + 14, w: Math.round(innerW * 0.54), h: 28 },
      text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.whatsapp ?? ""}`.trim(),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 17,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: ink,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "mc_footer_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 10,
      rect: { x: safeZone.left + Math.round(innerW * 0.56), y: footerTopY + 14, w: Math.round(innerW * 0.44), h: 28 },
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      style: {
        fontFamily: "Noto Sans",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: muted,
        align: "right",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.0",
    sceneId: `kroma_multicat_menu_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "multi_category_editorial_menu",
    format,
    polarity: "light",
    seed: 1150,
    artboard: {
      width,
      height,
      backgroundColor: paperBg,
      safeZone,
      grid: { kind: "12col", columns: 12, rows: 12, gutter: 24, margin: safeZone },
    },
    nodes,
    metadata: {
      createdAt: new Date().toISOString(),
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
    },
  };
}
