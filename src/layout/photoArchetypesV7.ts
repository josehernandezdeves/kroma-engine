/**
 * Kroma Render Core (KRC) — Extended Photo + Logo Styles (v0.7 · P15–P20)
 *   P15. photo_editorial_arch_menu_4x5  — Foto en arco (44%) + Menú Serif con dotted leaders (56%)
 *   P16. photo_film_frame_16x9          — Leica / Kodak 35mm Contact Sheet Widescreen 16:9
 *   P17. photo_vignelli_grid_4x5        — Massimo Vignelli / Pentagram Photo + Bloques sólidos
 *   P18. photo_colorblock_seam_1x1      — Uniqlo / Jacquemus Color-Block 1:1 cruzando costura
 *   P19. photo_industrial_spec_story    — Off-White / Virgil Abloh Spec Sheet 9:16 IG Story
 *   P20. photo_kinfolk_split_4x5        — Kinfolk / Cereal Split 48/52 Editorial
 */

import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, MenuItemData, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { loadVectorLogoInline } from "../image/assetLoader.ts";
import { buildBcvStamp, formatDualPrice, formatMenuItemsBcv } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { buildArchPath } from "../vectors/vectorSynthesizer.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

/* ============================================================================
 * P15. EDITORIAL ARCH MENU + PHOTO (4:5 Portrait — Foto en Arco + Carta Dual)
 * ============================================================================ */
export function buildPhotoEditorialArchMenu(params: {
  brand: BrandDNA;
  photoPath: string;
  sectionTitle: string;
  items: MenuItemData[];
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const paper = "#f6f0e4";
  const espresso = "#1d1510";
  const terracotta = "#b04324";
  const muted = "#5b5147";
  const nodes: SceneNode[] = [];

  // Cabecera editorial limpia
  nodes.push(
    fitTextNode({
      id: "am_brand",
      type: "text",
      role: "logo",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${params.brand.name}  ·  ${params.brand.contact.city ?? ""}`.toUpperCase(),
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.5, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.18,
        color: terracotta,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "am_bcv_top",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: paper,
      rect: { x: safeZone.left + innerW * 0.56, y: safeZone.top, w: innerW * 0.44, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: muted,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push({
    id: "am_rule_top",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: espresso,
    strokeWidth: 1.4,
    rect: { x: safeZone.left, y: safeZone.top + 38, w: innerW, h: 1.4 },
  });

  // Columna Izquierda (42%): Fotografía recortada en Arco Mediterráneo
  const archW = Math.round(innerW * 0.41);
  const archH = 920;
  const archX = safeZone.left;
  const archY = safeZone.top + 82;
  nodes.push({
    id: "am_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 4,
    locked: true,
    assetId: "wine_arch",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    clipPathData: buildArchPath(archX, archY, archW, archH),
    rect: { x: archX, y: archY, w: archW, h: archH },
  });
  nodes.push({
    id: "am_arch_outline",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "path",
    fill: "none",
    stroke: terracotta,
    strokeWidth: 1.4,
    rect: { x: archX + 10, y: archY - 10, w: archW, h: archH },
    pathData: buildArchPath(archX + 10, archY - 10, archW, archH),
  });

  // Columna Derecha (54%): Titular Serif + Lista de 4 platos con precios duales
  const menuX = archX + archW + 46;
  const menuW = safeZone.left + innerW - menuX;
  nodes.push(
    fitTextNode({
      id: "am_title",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.sectionTitle,
      effectiveBgColor: paper,
      rect: { x: menuX, y: archY + 6, w: menuW, h: 128 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 60,
        minFontSize: 40,
        maxFontSize: 64,
        fontWeight: 700,
        fontStyle: "italic",
        lineHeight: 1.0,
        letterSpacingEm: -0.015,
        color: espresso,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  const formatted = formatMenuItemsBcv(params.items.slice(0, 4), params.bcvRate, "exact_2dec");
  const startY = archY + 178;
  const rowStep = 185;

  formatted.forEach((item, idx) => {
    const ry = startY + idx * rowStep;
    nodes.push({
      id: `am_div_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      stroke: terracotta,
      strokeWidth: 1.1,
      strokeDasharray: "2 7",
      opacity: 0.65,
      rect: { x: menuX, y: ry - 18, w: menuW, h: 1.1 },
    });
    nodes.push(
      fitTextNode({
        id: `am_name_${idx}`,
        type: "text",
        role: "body",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: item.name,
        effectiveBgColor: paper,
        rect: { x: menuX, y: ry, w: menuW - 110, h: 36 },
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 28,
          minFontSize: 20,
          maxFontSize: 30,
          fontWeight: 700,
          lineHeight: 1.12,
          letterSpacingEm: -0.005,
          color: espresso,
          align: "left",
          maxLines: 1,
        },
      }).node
    );
    nodes.push(
      fitTextNode({
        id: `am_usd_${idx}`,
        type: "text",
        role: "price_primary",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: item.formatted.usdText,
        effectiveBgColor: paper,
        rect: { x: menuX + menuW - 106, y: ry - 2, w: 106, h: 36 },
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 30,
          minFontSize: 22,
          maxFontSize: 32,
          fontWeight: 700,
          lineHeight: 1.05,
          letterSpacingEm: 0,
          color: terracotta,
          align: "right",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );
    if (item.description) {
      nodes.push(
        fitTextNode({
          id: `am_desc_${idx}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 12,
          locked: true,
          text: item.description,
          effectiveBgColor: paper,
          rect: { x: menuX, y: ry + 44, w: menuW, h: 50 },
          style: {
            fontFamily: "Noto Serif",
            fontSize: 16,
            minFontSize: 13,
            maxFontSize: 17,
            fontWeight: 400,
            lineHeight: 1.38,
            letterSpacingEm: 0,
            color: muted,
            align: "left",
            maxLines: 2,
          },
        }).node
      );
    }
    nodes.push(
      fitTextNode({
        id: `am_bs_${idx}`,
        type: "text",
        role: "price_secondary",
        priority: 4,
        zIndex: 12,
        locked: true,
        text: item.formatted.bsText,
        effectiveBgColor: paper,
        rect: { x: menuX, y: ry + 102, w: menuW, h: 22 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 14,
          minFontSize: 12,
          maxFontSize: 15,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.02,
          color: muted,
          align: "left",
          tabularNums: true,
          maxLines: 1,
        },
      }).node
    );
  });

  // Footer
  nodes.push(
    fitTextNode({
      id: "am_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.whatsapp ?? ""}`,
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 26, w: innerW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.06,
        color: espresso,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `arch_menu_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_editorial_arch_menu_4x5",
    format,
    polarity: "light",
    seed: 701,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: paper, paperGrain: 0.036 },
    grid: { kind: "golden", columns: 2, rows: 8, gutter: 46, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.7.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P16. 35MM FILM CONTACT FRAME (16:9 Landscape — Leica / Kodak Darkroom)
 * ============================================================================ */
export function buildPhotoFilmFrame16x9(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  filmCode: string;
  headline: string;
  caption: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "landscape_banner";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1920 x 1080
  const innerW = width - safeZone.left - safeZone.right;

  const darkroom = "#101010";
  const amber = "#e69d35";
  const silver = "#f2f0ea";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Cabecera de película 35mm (números de fotograma en ámbar Kodak)
  nodes.push({
    id: "ff_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 148, 30, silver, "left"),
    aspectRatio: 148 / 30,
    rect: { x: safeZone.left, y: safeZone.top, w: 148, h: 30 },
  });
  nodes.push(
    fitTextNode({
      id: "ff_code",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.filmCode.toUpperCase(),
      effectiveBgColor: darkroom,
      rect: { x: safeZone.left + innerW * 0.45, y: safeZone.top + 4, w: innerW * 0.55, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.2,
        color: amber,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Fotograma 35mm en blanco y negro cálido (duotone oscuro->plata) con borde de negativo
  const frameY = safeZone.top + 56;
  const frameH = 620;
  nodes.push({
    id: "ff_frame_border",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 4,
    shape: "rect",
    fill: "none",
    stroke: "#363636",
    strokeWidth: 2,
    rect: { x: safeZone.left, y: frameY, w: innerW, h: frameH },
  });
  nodes.push({
    id: "ff_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 3,
    locked: true,
    assetId: "film_photo",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    duotone: { dark: "#12110f", light: "#ede6d6" },
    rect: { x: safeZone.left + 8, y: frameY + 8, w: innerW - 16, h: frameH - 16 },
  });

  // Banda tipográfica inferior estilo hoja de contacto de galería
  const botY = frameY + frameH + 38;
  nodes.push(
    fitTextNode({
      id: "ff_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: darkroom,
      rect: { x: safeZone.left, y: botY, w: innerW * 0.62, h: 74 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 60,
        minFontSize: 40,
        maxFontSize: 64,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.04,
        letterSpacingEm: -0.01,
        color: silver,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "ff_cap",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.caption,
      effectiveBgColor: darkroom,
      rect: { x: safeZone.left, y: botY + 78, w: innerW * 0.62, h: 32 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 14,
        maxFontSize: 18,
        fontWeight: 500,
        lineHeight: 1.3,
        letterSpacingEm: 0.02,
        color: "#b8b4ab",
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "ff_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${dual.usdText}  ·  ${dual.bsText}`,
      effectiveBgColor: darkroom,
      rect: { x: safeZone.left + innerW * 0.64, y: botY + 6, w: innerW * 0.36, h: 52 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 34,
        minFontSize: 22,
        maxFontSize: 38,
        fontWeight: 700,
        lineHeight: 1.05,
        letterSpacingEm: -0.01,
        color: amber,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "ff_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: darkroom,
      rect: { x: safeZone.left + innerW * 0.64, y: botY + 76, w: innerW * 0.36, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 11,
        maxFontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: "#b8b4ab",
        align: "right",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `film16x9_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_film_frame_16x9",
    format,
    polarity: "dark",
    seed: 702,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: darkroom, paperGrain: 0.04 },
    grid: { kind: "golden", columns: 12, rows: 6, gutter: 24, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.7.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P17. VIGNELLI / PENTAGRAM PHOTO-GRID (4:5 Portrait — Bloques Sólidos + Retícula)
 * ============================================================================ */
export function buildPhotoVignelliGrid(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  kicker: string;
  headline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const white = "#f8f8f6";
  const ink = "#101010";
  const cobalt = "#1540b5";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Foto full-bleed con retícula blanca estructural 3×4 estilo Massimo Vignelli
  nodes.push({
    id: "vig_photo",
    type: "image",
    role: "product_photo",
    priority: 1,
    zIndex: 1,
    locked: true,
    assetId: "arch_photo",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: 0, y: 0, w: width, h: height },
  });
  for (let i = 1; i < 3; i++) {
    nodes.push({
      id: `vig_gv_${i}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "line",
      stroke: white,
      strokeWidth: 1.2,
      opacity: 0.45,
      rect: { x: (width / 3) * i, y: 0, w: 0, h: height },
    });
  }
  for (let j = 1; j < 4; j++) {
    nodes.push({
      id: `vig_gh_${j}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "line",
      stroke: white,
      strokeWidth: 1.2,
      opacity: 0.45,
      rect: { x: 0, y: (height / 4) * j, w: width, h: 1.2 },
    });
  }

  // Bloque sólido superior izquierdo (celda 1×1): Logo + Kicker en negro puro
  const cellW = Math.round(width / 3);
  const cellH = Math.round(height / 4);
  nodes.push({
    id: "vig_top_block",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 8,
    locked: true,
    shape: "rect",
    fill: ink,
    rect: { x: safeZone.left, y: safeZone.top, w: cellW + 40, h: 132 },
  });
  nodes.push({
    id: "vig_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 108, 36, white, "left"),
    aspectRatio: 108 / 36,
    rect: { x: safeZone.left + 28, y: safeZone.top + 24, w: 108, h: 36 },
  });
  nodes.push(
    fitTextNode({
      id: "vig_kicker",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.kicker.toUpperCase(),
      effectiveBgColor: ink,
      rect: { x: safeZone.left + 28, y: safeZone.top + 82, w: cellW - 16, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: "#cbd5e1",
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Bloque inferior sólido azul cobalto (2 celdas de ancho × 1 celda de alto) con titular monumental
  const botBlockY = cellH * 3 - 86;
  const botBlockH = height - safeZone.bottom - botBlockY;
  nodes.push({
    id: "vig_bot_block",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 8,
    locked: true,
    shape: "rect",
    fill: cobalt,
    rect: { x: safeZone.left, y: botBlockY, w: innerW, h: botBlockH },
  });

  nodes.push(
    fitTextNode({
      id: "vig_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: cobalt,
      rect: { x: safeZone.left + 36, y: botBlockY + 34, w: innerW * 0.62, h: 175 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 74,
        minFontSize: 48,
        maxFontSize: 78,
        fontWeight: 900,
        lineHeight: 0.96,
        letterSpacingEm: -0.03,
        color: white,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "vig_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: cobalt,
      rect: { x: safeZone.left + innerW * 0.66, y: botBlockY + 42, w: innerW * 0.34 - 36, h: 72 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 66,
        minFontSize: 44,
        maxFontSize: 70,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: white,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "vig_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: cobalt,
      rect: { x: safeZone.left + innerW * 0.66, y: botBlockY + 122, w: innerW * 0.34 - 36, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: "#dbeafe",
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "vig_foot",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: cobalt,
      rect: { x: safeZone.left + 36, y: botBlockY + botBlockH - 46, w: innerW - 72, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: "#dbeafe",
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `vignelli_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_vignelli_grid_4x5",
    format,
    polarity: "dark",
    seed: 703,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: ink, paperGrain: 0.02 },
    grid: { kind: "modular", columns: 3, rows: 4, gutter: 0, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.7.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P18. COLOR-BLOCK SEAM SQUARE (1:1 — Uniqlo / Jacquemus Foto cruzando costura)
 * ============================================================================ */
export function buildPhotoColorBlockSeamSquare(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  headline: string;
  subheadline: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_square";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const cream = "#f7f3ea";
  const terracotta = "#b53f24";
  const ink = "#161513";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Costura vertical 42% terracota / 58% crema
  const seamX = Math.round(width * 0.42);
  nodes.push({
    id: "cb_left_block",
    type: "shape",
    role: "background",
    priority: 1,
    zIndex: 1,
    shape: "rect",
    fill: terracotta,
    rect: { x: 0, y: 0, w: seamX, h: height },
  });

  // Logo blanco en el bloque terracota izquierdo
  nodes.push({
    id: "cb_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_light",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 112, 38, cream, "left"),
    aspectRatio: 112 / 38,
    rect: { x: safeZone.left, y: safeZone.top, w: 112, h: 38 },
  });

  // Fotografía cuadrada enmarcada cruzando la costura bicolor (tensión visual!)
  const phX = safeZone.left + 120;
  const phY = safeZone.top + 86;
  const phW = innerW - 120;
  const phH = 510;
  nodes.push({
    id: "cb_photo_shadow",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 3,
    shape: "rect",
    fill: ink,
    rect: { x: phX + 12, y: phY + 12, w: phW, h: phH },
  });
  nodes.push({
    id: "cb_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 4,
    locked: true,
    assetId: "seam_photo",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: phX, y: phY, w: phW, h: phH },
  });

  // Precio en bloque terracota inferior izquierdo + Titular en bloque crema inferior derecho
  const lowerY = phY + phH + 56;
  nodes.push(
    fitTextNode({
      id: "cb_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: terracotta,
      rect: { x: safeZone.left, y: lowerY, w: seamX - safeZone.left - 24, h: 72 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 68,
        minFontSize: 44,
        maxFontSize: 72,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: cream,
        align: "left",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "cb_bs",
      type: "text",
      role: "price_secondary",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: terracotta,
      rect: { x: safeZone.left, y: lowerY + 78, w: seamX - safeZone.left - 24, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: cream,
        align: "left",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  const rightX = seamX + 42;
  const rightW = width - safeZone.right - rightX;
  nodes.push(
    fitTextNode({
      id: "cb_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: cream,
      rect: { x: rightX, y: lowerY - 6, w: rightW, h: 112 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 54,
        minFontSize: 36,
        maxFontSize: 58,
        fontWeight: 900,
        lineHeight: 0.98,
        letterSpacingEm: -0.025,
        color: ink,
        align: "left",
        maxLines: 2,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "cb_sub",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.subheadline,
      effectiveBgColor: cream,
      rect: { x: rightX, y: lowerY + 114, w: rightW, h: 52 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 16,
        fontWeight: 600,
        lineHeight: 1.4,
        letterSpacingEm: 0,
        color: "#44403c",
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  // Footer
  nodes.push(
    fitTextNode({
      id: "cb_foot_l",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}`,
      effectiveBgColor: terracotta,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 24, w: seamX - safeZone.left - 24, h: 24 },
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
      id: "cb_bcv",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: cream,
      rect: { x: rightX, y: height - safeZone.bottom - 24, w: rightW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: ink,
        align: "right",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `colorblock_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_colorblock_seam_1x1",
    format,
    polarity: "light",
    seed: 704,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: cream, paperGrain: 0.03 },
    grid: { kind: "swiss_asymmetric", columns: 4, rows: 4, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.7.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P19. INDUSTRIAL SPEC SHEET STORY (9:16 — Off-White / Virgil Abloh)
 * ============================================================================ */
export function buildPhotoIndustrialSpecStory(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  quoteTag: string; // ej. '"LIMITED DROP"'
  headline: string;
  specLines: string[];
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_story";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1080 x 1920 (top=210, bottom=250)
  const innerW = width - safeZone.left - safeZone.right;

  const thermal = "#f0efe9";
  const black = "#111111";
  const safetyOrange = "#d9480f";
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Header industrial con logo + etiqueta entre comillas
  nodes.push({
    id: "ind_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 96, 34, black, "left"),
    aspectRatio: 96 / 34,
    rect: { x: safeZone.left, y: safeZone.top, w: 96, h: 34 },
  });
  nodes.push(
    fitTextNode({
      id: "ind_quote",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.quoteTag.toUpperCase(),
      effectiveBgColor: thermal,
      rect: { x: safeZone.left + innerW * 0.4, y: safeZone.top + 6, w: innerW * 0.6, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: safetyOrange,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push({
    id: "ind_r1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: black,
    strokeWidth: 2,
    rect: { x: safeZone.left, y: safeZone.top + 52, w: innerW, h: 2 },
  });

  // Fotografía enmarcada en borde técnico negro
  const photoY = safeZone.top + 82;
  const photoH = 660;
  nodes.push({
    id: "ind_photo_box",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "rect",
    fill: "none",
    stroke: black,
    strokeWidth: 2.5,
    rect: { x: safeZone.left, y: photoY, w: innerW, h: photoH },
  });
  nodes.push({
    id: "ind_photo",
    type: "image",
    role: "product_photo",
    priority: 2,
    zIndex: 4,
    locked: true,
    assetId: "spec_sneaker",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: safeZone.left + 8, y: photoY + 8, w: innerW - 16, h: photoH - 16 },
  });

  // Titular Helvética industrial
  const headY = photoY + photoH + 40;
  nodes.push(
    fitTextNode({
      id: "ind_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline.toUpperCase(),
      effectiveBgColor: thermal,
      rect: { x: safeZone.left, y: headY, w: innerW, h: 170 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 84,
        minFontSize: 54,
        maxFontSize: 90,
        fontWeight: 900,
        lineHeight: 0.94,
        letterSpacingEm: -0.03,
        color: black,
        align: "left",
        uppercase: true,
        maxLines: 2,
      },
    }).node
  );

  // Bloque de líneas de especificación estilo etiqueta industrial
  const specY = headY + 188;
  params.specLines.slice(0, 3).forEach((line, idx) => {
    nodes.push(
      fitTextNode({
        id: `ind_spec_${idx}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 12,
        locked: true,
        text: line,
        effectiveBgColor: thermal,
        rect: { x: safeZone.left, y: specY + idx * 38, w: innerW * 0.62, h: 28 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 16,
          minFontSize: 13,
          maxFontSize: 17,
          fontWeight: 600,
          lineHeight: 1.2,
          letterSpacingEm: 0.03,
          color: black,
          align: "left",
          maxLines: 1,
        },
      }).node
    );
  });

  // Precio en bloque negro industrial
  const pW = 300;
  const pH = 128;
  const pX = width - safeZone.right - pW;
  nodes.push({
    id: "ind_pbox",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: black,
    rect: { x: pX, y: specY - 6, w: pW, h: pH },
  });
  nodes.push(
    fitTextNode({
      id: "ind_usd",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.usdText,
      effectiveBgColor: black,
      rect: { x: pX + 18, y: specY + 10, w: pW - 36, h: 64 },
      style: {
        fontFamily: "Nimbus Sans",
        fontSize: 60,
        minFontSize: 40,
        maxFontSize: 64,
        fontWeight: 900,
        lineHeight: 1.0,
        letterSpacingEm: -0.02,
        color: thermal,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "ind_bs",
      type: "text",
      role: "price_secondary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: dual.bsText,
      effectiveBgColor: black,
      rect: { x: pX + 18, y: specY + 80, w: pW - 36, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 16,
        minFontSize: 13,
        maxFontSize: 17,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0,
        color: "#f59e0b",
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );

  // Línea perforada + Footer dentro de safeZone inferior
  const footY = height - safeZone.bottom - 52;
  nodes.push({
    id: "ind_perf",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: black,
    strokeWidth: 1.5,
    strokeDasharray: "6 6",
    rect: { x: safeZone.left, y: footY - 22, w: innerW, h: 1.5 },
  });
  nodes.push(
    fitTextNode({
      id: "ind_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${params.brand.contact.instagram ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`,
      effectiveBgColor: thermal,
      rect: { x: safeZone.left, y: footY, w: innerW, h: 26 },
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
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `industrial_story_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_industrial_spec_story",
    format,
    polarity: "light",
    seed: 705,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: thermal, paperGrain: 0.036 },
    grid: { kind: "swiss_asymmetric", columns: 4, rows: 12, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.7.0",
      createdAt: new Date().toISOString(),
    },
  };
}

/* ============================================================================
 * P20. KINFOLK / CEREAL 50-50 HORIZONTAL SPLIT (4:5 Portrait)
 * ============================================================================ */
export function buildPhotoKinfolkSplit(params: {
  brand: BrandDNA;
  photoPath: string;
  logoSvgPath: string;
  issueTag: string;
  headline: string;
  body: string;
  priceUsd: number;
  bcvRate: number;
  bcvDate: string;
}): SceneGraph {
  const format: CanvasFormatId = "ig_post_portrait";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;

  const warmWhite = "#f7f4ee";
  const charcoal = "#1d1c1a";
  const muted = "#625e56";
  const splitY = Math.round(height * 0.48);
  const dual = formatDualPrice(params.priceUsd, params.bcvRate, "exact_2dec");
  const nodes: SceneNode[] = [];

  // Mitad inferior (52%): Fotografía a sangre completa ultra-limpia
  nodes.push({
    id: "kf_photo",
    type: "image",
    role: "product_photo",
    priority: 1,
    zIndex: 2,
    locked: true,
    assetId: "kinfolk_photo",
    src: params.photoPath,
    fit: "cover",
    focalPoint: { x: 0.5, y: 0.5 },
    rect: { x: 0, y: splitY, w: width, h: height - splitY },
  });

  // Etiqueta minimalista flotante en la esquina inferior derecha sobre la foto
  const tagW = 310;
  const tagH = 88;
  const tagX = width - safeZone.right - tagW;
  const tagY = height - safeZone.bottom - tagH;
  nodes.push({
    id: "kf_price_tag",
    type: "shape",
    role: "badge",
    priority: 5,
    zIndex: 10,
    locked: true,
    shape: "rect",
    fill: warmWhite,
    rect: { x: tagX, y: tagY, w: tagW, h: tagH },
  });
  nodes.push(
    fitTextNode({
      id: "kf_price_txt",
      type: "text",
      role: "price_primary",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: `${dual.usdText}  ·  ${dual.bsText}`,
      effectiveBgColor: warmWhite,
      rect: { x: tagX + 20, y: tagY + 18, w: tagW - 40, h: 30 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 26,
        minFontSize: 18,
        maxFontSize: 28,
        fontWeight: 700,
        lineHeight: 1.05,
        letterSpacingEm: 0.01,
        color: charcoal,
        align: "center",
        tabularNums: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "kf_bcv_tag",
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: buildBcvStamp(params.bcvRate, params.bcvDate),
      effectiveBgColor: warmWhite,
      rect: { x: tagX + 16, y: tagY + 54, w: tagW - 32, h: 20 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 11,
        minFontSize: 10,
        maxFontSize: 12,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.01,
        color: muted,
        align: "center",
        maxLines: 1,
      },
    }).node
  );

  // Mitad superior (48%): Calma Kinfolk — Logo centrado + Issue + Titular Serif + Body
  nodes.push({
    id: "kf_logo",
    type: "logo",
    role: "logo",
    priority: 5,
    zIndex: 12,
    locked: true,
    variant: "mono_dark",
    src: params.logoSvgPath,
    svgInline: loadVectorLogoInline(params.logoSvgPath, 108, 36, charcoal, "center"),
    aspectRatio: 108 / 36,
    rect: { x: width * 0.5 - 54, y: safeZone.top, w: 108, h: 36 },
  });
  nodes.push(
    fitTextNode({
      id: "kf_issue",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.issueTag.toUpperCase(),
      effectiveBgColor: warmWhite,
      rect: { x: safeZone.left, y: safeZone.top + 66, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.1,
        letterSpacingEm: 0.24,
        color: muted,
        align: "center",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "kf_head",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: params.headline,
      effectiveBgColor: warmWhite,
      rect: { x: safeZone.left + 20, y: safeZone.top + 114, w: innerW - 40, h: 175 },
      style: {
        fontFamily: "Noto Serif Display",
        fontSize: 74,
        minFontSize: 48,
        maxFontSize: 80,
        fontWeight: 300,
        lineHeight: 1.02,
        letterSpacingEm: -0.015,
        color: charcoal,
        align: "center",
        maxLines: 2,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "kf_body",
      type: "text",
      role: "subheadline",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: params.body,
      effectiveBgColor: warmWhite,
      rect: { x: safeZone.left + 80, y: safeZone.top + 312, w: innerW - 160, h: 66 },
      style: {
        fontFamily: "Noto Serif",
        fontSize: 20,
        minFontSize: 15,
        maxFontSize: 21,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.4,
        letterSpacingEm: 0,
        color: muted,
        align: "center",
        maxLines: 2,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `kinfolk_${params.brand.brandId}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: "photo_kinfolk_split_4x5",
    format,
    polarity: "light",
    seed: 706,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: warmWhite, paperGrain: 0.024 },
    grid: { kind: "golden", columns: 1, rows: 8, gutter: 20, margin: safeZone },
    nodes,
    metadata: {
      bcvRate: params.bcvRate,
      bcvDate: params.bcvDate,
      appliedRepairs: [],
      engineVersion: "0.7.0",
      createdAt: new Date().toISOString(),
    },
  };
}
