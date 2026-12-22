/**
 * Kroma Render Core (KRC) — Layout Engine & Constraint Solver
 * Perfiles de artboard y safe-zones por plataforma, detección de colisiones AABB,
 * balance visual por centro de masa y arquetipos paramétricos de estudio.
 */

import { deriveColorHarmony, selectLogoVariant } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type {
  CanvasFormatId,
  MenuItemData,
  Rect,
  SafeZone,
  SceneGraph,
  SceneNode,
  TextNode,
} from "../contracts/scene.ts";
import { buildBcvStamp, formatMenuItemsBcv } from "../pricing/bcvPricing.ts";
import {
  fitTextNode,
  modularScale,
} from "../typography/typographyEngine.ts";
import { synthesizeDecorations } from "../vectors/vectorSynthesizer.ts";

export interface FormatProfile {
  id: CanvasFormatId;
  width: number;
  height: number;
  bleedPx: number;
  safeZone: SafeZone;
}

export const FORMAT_PROFILES: Record<CanvasFormatId, FormatProfile> = {
  ig_post_square: {
    id: "ig_post_square",
    width: 1080,
    height: 1080,
    bleedPx: 0,
    safeZone: { top: 76, right: 76, bottom: 76, left: 76 },
  },
  ig_post_portrait: {
    id: "ig_post_portrait",
    width: 1080,
    height: 1350,
    bleedPx: 0,
    safeZone: { top: 84, right: 76, bottom: 84, left: 76 },
  },
  ig_story: {
    id: "ig_story",
    width: 1080,
    height: 1920,
    bleedPx: 0,
    safeZone: { top: 210, right: 76, bottom: 250, left: 76 },
  },
  wa_status: {
    id: "wa_status",
    width: 1080,
    height: 1920,
    bleedPx: 0,
    safeZone: { top: 210, right: 76, bottom: 250, left: 76 },
  },
  landscape_banner: {
    id: "landscape_banner",
    width: 1920,
    height: 1080,
    bleedPx: 0,
    safeZone: { top: 86, right: 96, bottom: 86, left: 96 },
  },
  flyer_a5: {
    id: "flyer_a5",
    width: 1050,
    height: 1485,
    bleedPx: 24,
    safeZone: { top: 80, right: 80, bottom: 80, left: 80 },
  },
  menu_letter: {
    id: "menu_letter",
    width: 816,
    height: 1056,
    bleedPx: 0,
    safeZone: { top: 56, right: 56, bottom: 56, left: 56 },
  },
  menu_a4: {
    id: "menu_a4",
    width: 794,
    height: 1123,
    bleedPx: 0,
    safeZone: { top: 54, right: 54, bottom: 54, left: 54 },
  },
};

export function rectsIntersect(a: Rect, b: Rect, padding = 0): boolean {
  return !(
    a.x + a.w + padding <= b.x ||
    b.x + b.w + padding <= a.x ||
    a.y + a.h + padding <= b.y ||
    b.y + b.h + padding <= a.y
  );
}

/** Detecta colisiones AABB solo entre nodos visibles de contenido crítico */
export function findCollisions(
  nodes: SceneNode[]
): Array<{ a: SceneNode; b: SceneNode }> {
  const critical = nodes.filter(
    (n) =>
      n.role !== "background" &&
      n.role !== "decoration" &&
      n.role !== "scrim" &&
      n.role !== "product_photo"
  );
  const collisions: Array<{ a: SceneNode; b: SceneNode }> = [];
  for (let i = 0; i < critical.length; i++) {
    for (let j = i + 1; j < critical.length; j++) {
      const a = critical[i]!;
      const b = critical[j]!;
      // Permitir que texto o logo viva sobre shapes de fondo (rect, pill, circle, path badge)
      if (a.type === "shape" && (b.type === "text" || b.type === "logo")) continue;
      if (b.type === "shape" && (a.type === "text" || a.type === "logo")) continue;
      if (a.type === "shape" && b.type === "shape") continue;
      if (rectsIntersect(a.rect, b.rect, 0)) {
        collisions.push({ a, b });
      }
    }
  }
  return collisions;
}

/** Calcula el centro de masa visual ponderado por área y prioridad */
export function computeVisualCenter(
  nodes: SceneNode[],
  width: number,
  height: number
): { x: number; y: number; deviation: number } {
  let sumW = 0;
  let sumX = 0;
  let sumY = 0;
  for (const n of nodes) {
    if (n.role === "background" || n.role === "decoration" || n.role === "scrim") {
      continue;
    }
    const area = n.rect.w * n.rect.h;
    const weight = area * (0.6 + n.priority * 0.25);
    sumW += weight;
    sumX += (n.rect.x + n.rect.w * 0.5) * weight;
    sumY += (n.rect.y + n.rect.h * 0.5) * weight;
  }
  if (sumW === 0) return { x: 0.5, y: 0.5, deviation: 0 };
  const nx = sumX / sumW / width;
  const ny = sumY / sumW / height;
  return {
    x: Math.round(nx * 1000) / 1000,
    y: Math.round(ny * 1000) / 1000,
    deviation: Math.round(Math.hypot(nx - 0.5, ny - 0.5) * 1000) / 1000,
  };
}

/**
 * Resuelve colisiones AABB empujando verticalmente el nodo de menor prioridad
 * hacia abajo dentro del safe zone.
 */
export function solveLayoutConstraints(scene: SceneGraph): {
  scene: SceneGraph;
  fixesApplied: string[];
} {
  const nodes = scene.nodes.map((n) => ({ ...n, rect: { ...n.rect } }));
  const fixes: string[] = [];
  const { safeZone, height } = scene.artboard;
  const maxY = height - safeZone.bottom;

  for (let pass = 0; pass < 3; pass++) {
    const collisions = findCollisions(nodes);
    if (collisions.length === 0) break;
    for (const { a, b } of collisions) {
      if (a.locked && b.locked) continue;
      const mover = a.priority <= b.priority ? a : b;
      const anchor = mover === a ? b : a;
      if (mover.locked) continue;
      const targetY = anchor.rect.y + anchor.rect.h + 12;
      if (targetY + mover.rect.h <= maxY) {
        mover.rect.y = targetY;
        fixes.push(`resolved_collision:${mover.id}_below_${anchor.id}`);
      }
    }
  }

  return { scene: { ...scene, nodes }, fixesApplied: fixes };
}

/**
 * Arquetipo 1 de nivel estudio: Menú / Lista de precios editorial con
 * precios duales ($ / Bs. BCV), marca de agua sutil y safe zones exactas.
 */
export function buildMenuBcvScene(params: {
  brand: BrandDNA;
  format?: CanvasFormatId;
  polarity?: "dark" | "light";
  title: string;
  subtitle: string;
  badgeText?: string;
  items: MenuItemData[];
  bcvRate: number;
  bcvDate?: string;
  seed?: number;
}): SceneGraph {
  const format = params.format ?? "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const polarity =
    params.polarity ??
    (params.brand.style.preferredPolarity === "auto"
      ? "dark"
      : params.brand.style.preferredPolarity);
  const seed = params.seed ?? 42;
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const harmony = deriveColorHarmony(
    params.brand.palette.primary,
    params.brand.palette.secondary,
    params.brand.palette.accent,
    polarity
  );
  const logoVariant = selectLogoVariant(harmony.background);
  const logoAsset =
    params.brand.logos.find((l) => l.variant === logoVariant) ??
    params.brand.logos[0];

  const nodes: SceneNode[] = [
    ...synthesizeDecorations({
      width,
      height,
      motif: params.brand.style.motifFamily,
      colorA: harmony.glowA,
      colorB: harmony.glowB,
      polarity,
      seed,
    }),
  ];

  // Top accent bar
  nodes.push({
    id: "top_accent_bar",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "rect",
    rect: { x: 0, y: 0, w: width, h: 12 },
    gradient: {
      kind: "linear",
      angleDeg: 90,
      stops: [
        { offset: 0, color: params.brand.palette.primary },
        { offset: 0.5, color: params.brand.palette.secondary },
        { offset: 1, color: params.brand.palette.accent },
      ],
    },
  });

  // Logo top-left
  if (logoAsset) {
    const logoH = 62;
    const logoW = Math.round(logoH * logoAsset.aspectRatio);
    nodes.push({
      id: "brand_logo",
      type: "logo",
      role: "logo",
      priority: 5,
      zIndex: 10,
      locked: true,
      variant: logoAsset.variant,
      src: logoAsset.src,
      svgInline: logoAsset.svgInline,
      aspectRatio: logoAsset.aspectRatio,
      rect: { x: safeZone.left, y: safeZone.top, w: logoW, h: logoH },
    });
  }

  // Promo badge pill top-right
  const badgeLabel = (params.badgeText ?? "LISTA DE PRECIOS").toUpperCase();
  const badgeW = 240;
  const badgeH = 44;
  nodes.push({
    id: "header_badge_bg",
    type: "shape",
    role: "badge",
    priority: 3,
    zIndex: 10,
    shape: "pill",
    radius: 22,
    fill: harmony.badgeBg,
    rect: {
      x: width - safeZone.right - badgeW,
      y: safeZone.top + 8,
      w: badgeW,
      h: badgeH,
    },
  });
  nodes.push(
    fitTextNode({
      id: "header_badge_text",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 11,
      text: badgeLabel,
      effectiveBgColor: harmony.badgeBg,
      rect: {
        x: width - safeZone.right - badgeW + 14,
        y: safeZone.top + 16,
        w: badgeW - 28,
        h: 28,
      },
      style: {
        fontFamily: params.brand.typography.bodyFamily,
        fontSize: 16,
        minFontSize: 12,
        maxFontSize: 17,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: params.brand.typography.uppercaseTrackingEm,
        color: harmony.badgeText,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Headline + Subheadline
  const headY = safeZone.top + 96;
  const headlineSize = modularScale(26, params.brand.typography.modularRatio, 3);
  nodes.push(
    fitTextNode({
      id: "headline",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      text: params.title,
      effectiveBgColor: harmony.background,
      rect: { x: safeZone.left, y: headY, w: innerW, h: 86 },
      style: {
        fontFamily: params.brand.typography.displayFamily,
        fontSize: headlineSize,
        minFontSize: 34,
        maxFontSize: 70,
        fontWeight: 800,
        lineHeight: 1.06,
        letterSpacingEm: params.brand.typography.displayTrackingEm,
        color: harmony.textPrimary,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "subheadline",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      text: params.subtitle,
      effectiveBgColor: harmony.background,
      rect: { x: safeZone.left, y: headY + 96, w: innerW, h: 48 },
      style: {
        fontFamily: params.brand.typography.bodyFamily,
        fontSize: 23,
        minFontSize: 17,
        maxFontSize: 26,
        fontWeight: 500,
        lineHeight: 1.3,
        letterSpacingEm: 0,
        color: harmony.textSecondary,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Menu rows container calculation
  const formattedItems = formatMenuItemsBcv(params.items, params.bcvRate, "exact_2dec");
  const listStartY = headY + 172;
  const footerReserve = 128;
  const availableListH = height - safeZone.bottom - footerReserve - listStartY;
  const rowCount = Math.max(1, formattedItems.length);
  const gap = rowCount > 6 ? 12 : 16;
  const rowH = Math.min(116, Math.floor((availableListH - gap * (rowCount - 1)) / rowCount));

  formattedItems.forEach((item, idx) => {
    const ry = listStartY + idx * (rowH + gap);
    nodes.push({
      id: `item_card_${idx}`,
      type: "shape",
      role: "menu_item",
      priority: 2,
      zIndex: 8,
      shape: "rect",
      radius: params.brand.style.borderRadiusScale,
      fill: harmony.surface,
      stroke: harmony.surfaceBorder,
      strokeWidth: 1.5,
      rect: { x: safeZone.left, y: ry, w: innerW, h: rowH },
    });

    // Left accent notch
    nodes.push({
      id: `item_notch_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 9,
      shape: "rect",
      radius: 3,
      fill: idx % 2 === 0 ? params.brand.palette.primary : harmony.accent,
      rect: { x: safeZone.left, y: ry + 14, w: 6, h: rowH - 28 },
    });

    const priceColW = 210;
    const textColW = innerW - priceColW - 60;

    nodes.push(
      fitTextNode({
        id: `item_name_${idx}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 12,
        text: item.name,
        effectiveBgColor: harmony.surface,
        rect: {
          x: safeZone.left + 28,
          y: ry + (item.description ? 16 : rowH * 0.28),
          w: textColW,
          h: 36,
        },
        style: {
          fontFamily: params.brand.typography.displayFamily,
          fontSize: 25,
          minFontSize: 18,
          maxFontSize: 28,
          fontWeight: 700,
          lineHeight: 1.15,
          letterSpacingEm: -0.01,
          color: harmony.textPrimary,
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    if (item.description) {
      nodes.push(
        fitTextNode({
          id: `item_desc_${idx}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 12,
          text: item.description,
          effectiveBgColor: harmony.surface,
          rect: {
            x: safeZone.left + 28,
            y: ry + 54,
            w: textColW,
            h: Math.max(24, rowH - 64),
          },
          style: {
            fontFamily: params.brand.typography.bodyFamily,
            fontSize: 17,
            minFontSize: 13,
            maxFontSize: 19,
            fontWeight: 400,
            lineHeight: 1.25,
            letterSpacingEm: 0,
            color: harmony.textSecondary,
            align: "left",
            maxLines: 1,
          },
        }).node
      );
    }

    // Price USD (primary, tabular)
    nodes.push(
      fitTextNode({
        id: `item_usd_${idx}`,
        type: "text",
        role: "price_primary",
        priority: 5,
        zIndex: 12,
        dataBinding: `items[${idx}].priceUsd`,
        text: item.formatted.usdText,
        effectiveBgColor: harmony.surface,
        rect: {
          x: width - safeZone.right - priceColW - 24,
          y: ry + Math.round(rowH * 0.16),
          w: priceColW,
          h: 38,
        },
        style: {
          fontFamily: params.brand.typography.displayFamily,
          fontSize: 31,
          minFontSize: 22,
          maxFontSize: 34,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacingEm: -0.015,
          color: harmony.accent,
          align: "right",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );

    // Price Bs. (secondary, tabular)
    nodes.push(
      fitTextNode({
        id: `item_bs_${idx}`,
        type: "text",
        role: "price_secondary",
        priority: 4,
        zIndex: 12,
        dataBinding: `items[${idx}].priceBs`,
        text: item.formatted.bsText,
        effectiveBgColor: harmony.surface,
        rect: {
          x: width - safeZone.right - priceColW - 24,
          y: ry + Math.round(rowH * 0.56),
          w: priceColW,
          h: 26,
        },
        style: {
          fontFamily: params.brand.typography.bodyFamily,
          fontSize: 17,
          minFontSize: 13,
          maxFontSize: 19,
          fontWeight: 600,
          lineHeight: 1.15,
          letterSpacingEm: 0,
          color: harmony.textSecondary,
          align: "right",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );
  });

  // Footer divider + Contact + BCV stamp
  const footerY = height - safeZone.bottom - 88;
  nodes.push({
    id: "footer_divider",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 10,
    shape: "line",
    stroke: harmony.surfaceBorder,
    strokeWidth: 1.5,
    rect: { x: safeZone.left, y: footerY, w: innerW, h: 1.5 },
  });

  const contactParts = [
    params.brand.contact.instagram,
    params.brand.contact.whatsapp,
    params.brand.contact.city,
  ].filter(Boolean);

  nodes.push(
    fitTextNode({
      id: "footer_contact",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      text: contactParts.join("  ·  ") || params.brand.name,
      effectiveBgColor: harmony.background,
      rect: { x: safeZone.left, y: footerY + 22, w: innerW * 0.54, h: 32 },
      style: {
        fontFamily: params.brand.typography.bodyFamily,
        fontSize: 19,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0,
        color: harmony.textPrimary,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bcv_stamp",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      dataBinding: "bcv.rate",
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: harmony.background,
      rect: {
        x: safeZone.left + innerW * 0.58,
        y: footerY + 24,
        w: innerW * 0.42,
        h: 28,
      },
      style: {
        fontFamily: params.brand.typography.bodyFamily,
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.01,
        color: harmony.textSecondary,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `scene_${params.brand.brandId}_${seed}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "menu_bcv_editorial",
    format,
    polarity,
    seed,
    artboard: {
      width,
      height,
      bleedPx: profile.bleedPx,
      safeZone,
      backgroundColor: harmony.background,
    },
    grid: {
      kind: "12col",
      columns: 12,
      rows: 12,
      gutter: 24,
      margin: safeZone,
    },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.1.0",
      createdAt: new Date().toISOString(),
    },
  };
}
