/**
 * Kroma Prisma Engine (v0.8) — Pentagram / Wolff Olins One-Page Brand Identity Sheet
 * Genera automáticamente un Manual de Marca visual en 1 página (1920×1080)
 * a partir de cualquier brand.json extraído por extractBrandDNA().
 */

import {
  apcaContrast,
  ensureReadableForeground,
  hexToOklch,
} from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { getIndustryProfile } from "../typography/fontVault.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

function formatOklchLabel(hex: string): string {
  const o = hexToOklch(hex);
  return `L${(o.l * 100).toFixed(0)} C${o.c.toFixed(2)} H${Math.round(o.h)}°`;
}

export function buildBrandIdentitySheet(brand: BrandDNA): SceneGraph {
  const format: CanvasFormatId = "landscape_banner";
  const profile = FORMAT_PROFILES[format];
  const { width, height, safeZone } = profile; // 1920 x 1080
  const innerW = width - safeZone.left - safeZone.right;

  const paper = brand.palette.neutralLight;
  const ink = brand.palette.neutralDark;
  const primary = brand.palette.primary;
  const secondary = brand.palette.secondary;
  const accent = brand.palette.accent;
  const onPaper = ensureReadableForeground(ink, paper, 80, 9.0).color;
  const muted = ensureReadableForeground("#57534e", paper, 60, 4.6).color;
  const indProfile = getIndustryProfile(brand.industry);

  const nodes: SceneNode[] = [];

  // Barra superior cromática fina de la marca (identidad Wolff Olins)
  nodes.push({
    id: "bs_top_bar",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "rect",
    fill: primary,
    rect: { x: 0, y: 0, w: width, h: 12 },
  });

  // HEADER PENTAGRAM: Nombre de marca + Rubro + Meta
  nodes.push(
    fitTextNode({
      id: "bs_title",
      type: "text",
      role: "headline",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: brand.name,
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: safeZone.top, w: innerW * 0.48, h: 62 },
      style: {
        fontFamily: brand.typography.displayFamily,
        fontSize: 54,
        minFontSize: 36,
        maxFontSize: 58,
        fontWeight: 700,
        lineHeight: 1.04,
        letterSpacingEm: brand.typography.displayTrackingEm,
        color: onPaper,
        align: "left",
        maxLines: 1,
      },
    }).node
  );
  nodes.push(
    fitTextNode({
      id: "bs_meta",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `BRAND IDENTITY SHEET · ${brand.industry.toUpperCase()} · KROMA PRISMA V0.8`,
      effectiveBgColor: paper,
      rect: { x: safeZone.left + innerW * 0.52, y: safeZone.top + 14, w: innerW * 0.48, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 12,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: muted,
        align: "right",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  const rule1Y = safeZone.top + 74;
  nodes.push({
    id: "bs_rule_1",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 1.6,
    rect: { x: safeZone.left, y: rule1Y, w: innerW, h: 1.6 },
  });

  // =========================================================================
  // SECCIÓN MEDIA (y = rule1Y + 28 .. +440): IZQ Logos (46%) | DER Tipografía (50%)
  // =========================================================================
  const midY = rule1Y + 30;
  const leftW = Math.round(innerW * 0.46);
  const rightX = safeZone.left + leftW + 52;
  const rightW = innerW - leftW - 52;

  // Divisor vertical arquitectónico
  nodes.push({
    id: "bs_mid_vdiv",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 0.9,
    opacity: 0.25,
    rect: { x: safeZone.left + leftW + 26, y: midY, w: 0, h: 388 },
  });

  // --- PANEL IZQUIERDO: SISTEMA DE LOGOS RESCATADOS ---
  nodes.push(
    fitTextNode({
      id: "bs_logo_sec",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: "01 · SISTEMA DE LOGOS (RESCATADOS & NORMALIZADOS)",
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: midY, w: leftW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: muted,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  const logoColor = brand.logos.find((l) => l.variant === "full_color") ?? brand.logos[0];
  const logoLight = brand.logos.find((l) => l.variant === "mono_light") ?? logoColor;
  const logoDark = brand.logos.find((l) => l.variant === "mono_dark") ?? logoColor;

  const logoBoxY = midY + 38;
  const mainBoxH = 196;
  // Caja principal Color (con marcas de área de respeto)
  nodes.push({
    id: "bs_logo_main_box",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 4,
    shape: "rect",
    fill: "#ffffff",
    stroke: ink,
    strokeWidth: 1,
    opacity: 0.95,
    rect: { x: safeZone.left, y: logoBoxY, w: leftW, h: mainBoxH },
  });
  if (logoColor) {
    nodes.push({
      id: "bs_logo_main_img",
      type: "image",
      role: "product_photo",
      priority: 5,
      zIndex: 10,
      locked: true,
      assetId: logoColor.id,
      src: logoColor.src,
      fit: "contain",
      focalPoint: { x: 0.5, y: 0.5 },
      rect: {
        x: safeZone.left + 44,
        y: logoBoxY + 28,
        w: leftW - 88,
        h: mainBoxH - 56,
      },
    });
  }

  // Dos cajas inferiores: Monocromo Claro sobre Oscuro | Monocromo Oscuro sobre Claro
  const subBoxY = logoBoxY + mainBoxH + 18;
  const subBoxH = 134;
  const subBoxW = Math.round((leftW - 18) * 0.5);

  nodes.push({
    id: "bs_logo_dark_box",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 4,
    shape: "rect",
    fill: ink,
    rect: { x: safeZone.left, y: subBoxY, w: subBoxW, h: subBoxH },
  });
  if (logoLight) {
    nodes.push({
      id: "bs_logo_light_img",
      type: "image",
      role: "product_photo",
      priority: 5,
      zIndex: 10,
      locked: true,
      assetId: logoLight.id,
      src: logoLight.src,
      fit: "contain",
      focalPoint: { x: 0.5, y: 0.5 },
      rect: {
        x: safeZone.left + 32,
        y: subBoxY + 22,
        w: subBoxW - 64,
        h: subBoxH - 44,
      },
    });
  }

  nodes.push({
    id: "bs_logo_light_box",
    type: "shape",
    role: "decoration",
    priority: 2,
    zIndex: 4,
    shape: "rect",
    fill: "#ffffff",
    stroke: ink,
    strokeWidth: 1,
    rect: { x: safeZone.left + subBoxW + 18, y: subBoxY, w: subBoxW, h: subBoxH },
  });
  if (logoDark) {
    nodes.push({
      id: "bs_logo_dark_img",
      type: "image",
      role: "product_photo",
      priority: 5,
      zIndex: 10,
      locked: true,
      assetId: logoDark.id,
      src: logoDark.src,
      fit: "contain",
      focalPoint: { x: 0.5, y: 0.5 },
      rect: {
        x: safeZone.left + subBoxW + 18 + 32,
        y: subBoxY + 22,
        w: subBoxW - 64,
        h: subBoxH - 44,
      },
    });
  }

  // --- PANEL DERECHO: SPECIMEN TIPOGRÁFICO & VOZ DE MARCA ---
  nodes.push(
    fitTextNode({
      id: "bs_type_sec",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: "02 · TIPOGRAFÍA & TONO DE VOZ",
      effectiveBgColor: paper,
      rect: { x: rightX, y: midY, w: rightW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: muted,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Specimen gigante Aa Bb Cc
  nodes.push(
    fitTextNode({
      id: "bs_type_specimen",
      type: "text",
      role: "body",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: "Aa Bb Cc 0123",
      effectiveBgColor: paper,
      rect: { x: rightX, y: midY + 34, w: rightW, h: 122 },
      style: {
        fontFamily: brand.typography.displayFamily,
        fontSize: 102,
        minFontSize: 64,
        maxFontSize: 108,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacingEm: brand.typography.displayTrackingEm,
        color: onPaper,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bs_type_meta",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `DISPLAY: ${brand.typography.displayFamily}  ·  BODY: ${brand.typography.bodyFamily}  ·  RATIO: ${brand.typography.modularRatio}`,
      effectiveBgColor: paper,
      rect: { x: rightX, y: midY + 168, w: rightW, h: 26 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 14,
        minFontSize: 11,
        maxFontSize: 15,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: ensureReadableForeground(primary, paper, 55, 4.5).color,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  // Línea separadora + Voz de marca + Estilos recomendados
  nodes.push({
    id: "bs_type_rule",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 0.8,
    opacity: 0.25,
    rect: { x: rightX, y: midY + 214, w: rightW, h: 0.8 },
  });

  nodes.push(
    fitTextNode({
      id: "bs_voice_adj",
      type: "text",
      role: "body",
      priority: 5,
      zIndex: 12,
      locked: true,
      text: indProfile.adjectives.join("   ·   ").toUpperCase(),
      effectiveBgColor: paper,
      rect: { x: rightX, y: midY + 236, w: rightW, h: 30 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 17,
        minFontSize: 13,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacingEm: 0.12,
        color: onPaper,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bs_voice_quote",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `“${indProfile.voiceExample}”`,
      effectiveBgColor: paper,
      rect: { x: rightX, y: midY + 278, w: rightW, h: 58 },
      style: {
        fontFamily: brand.typography.displayFamily,
        fontSize: 22,
        minFontSize: 16,
        maxFontSize: 24,
        fontWeight: 400,
        fontStyle: "italic",
        lineHeight: 1.35,
        letterSpacingEm: 0,
        color: muted,
        align: "left",
        maxLines: 2,
      },
    }).node
  );

  nodes.push(
    fitTextNode({
      id: "bs_styles_rec",
      type: "text",
      role: "body",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `ARQUETIPOS SUGERIDOS: ${indProfile.recommendedStyles.slice(0, 3).join(" · ")}`,
      effectiveBgColor: paper,
      rect: { x: rightX, y: midY + 354, w: rightW, h: 24 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.03,
        color: muted,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  // =========================================================================
  // SECCIÓN INFERIOR: MATRIZ DE COLORES OKLCH + APCA (5 SWATCHES)
  // =========================================================================
  const swSecY = midY + 422;
  nodes.push({
    id: "bs_rule_2",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 5,
    shape: "line",
    stroke: ink,
    strokeWidth: 1.2,
    rect: { x: safeZone.left, y: swSecY, w: innerW, h: 1.2 },
  });
  nodes.push(
    fitTextNode({
      id: "bs_color_sec",
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: "03 · PALETA EXTRAÍDA EN CIELAB / OKLCH & CONTRASTE APCA",
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: swSecY + 18, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: muted,
        align: "left",
        uppercase: true,
        maxLines: 1,
      },
    }).node
  );

  const swatches: Array<{ label: string; hex: string }> = [
    { label: "PRIMARY", hex: primary },
    { label: "SECONDARY", hex: secondary },
    { label: "ACCENT", hex: accent },
    { label: "NEUTRAL DARK", hex: ink },
    { label: "NEUTRAL LIGHT", hex: paper },
  ];

  const swGap = 24;
  const swW = Math.floor((innerW - swGap * 4) / 5);
  const swY = swSecY + 54;
  const swH = 224;

  swatches.forEach((sw, idx) => {
    const sx = safeZone.left + idx * (swW + swGap);
    const chipColorH = 128;
    const chipMetaY = swY + chipColorH;
    const chipMetaH = swH - chipColorH;
    const bestFg = ensureReadableForeground("#ffffff", sw.hex, 60, 4.5).color;
    const apcaVal = Math.abs(apcaContrast(bestFg, sw.hex)).toFixed(0);

    // Pantone / Pentagram two-tier swatch chip: color puro arriba + ficha blanca abajo (100% legible siempre!)
    nodes.push({
      id: `bs_sw_card_${idx}`,
      type: "shape",
      role: "badge",
      priority: 4,
      zIndex: 6,
      locked: true,
      shape: "rect",
      fill: "#ffffff",
      stroke: ink,
      strokeWidth: 1.1,
      rect: { x: sx, y: swY, w: swW, h: swH },
    });
    nodes.push({
      id: `bs_sw_color_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 3,
      zIndex: 7,
      locked: true,
      shape: "rect",
      fill: sw.hex,
      rect: { x: sx + 1, y: swY + 1, w: swW - 2, h: chipColorH },
    });
    nodes.push({
      id: `bs_sw_div_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 8,
      shape: "line",
      stroke: ink,
      strokeWidth: 0.8,
      opacity: 0.25,
      rect: { x: sx, y: chipMetaY, w: swW, h: 0.8 },
    });

    nodes.push(
      fitTextNode({
        id: `bs_sw_lbl_${idx}`,
        type: "text",
        role: "kicker",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: sw.label,
        effectiveBgColor: "#ffffff",
        rect: { x: sx + 18, y: chipMetaY + 14, w: swW - 36, h: 18 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 12,
          minFontSize: 10,
          maxFontSize: 13,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: "#52525b",
          align: "left",
          uppercase: true,
          maxLines: 1,
        },
      }).node
    );

    nodes.push(
      fitTextNode({
        id: `bs_sw_hex_${idx}`,
        type: "text",
        role: "body",
        priority: 5,
        zIndex: 12,
        locked: true,
        text: sw.hex.toUpperCase(),
        effectiveBgColor: "#ffffff",
        rect: { x: sx + 18, y: chipMetaY + 36, w: swW - 36, h: 28 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 23,
          minFontSize: 18,
          maxFontSize: 25,
          fontWeight: 700,
          lineHeight: 1.0,
          letterSpacingEm: 0.02,
          color: "#111111",
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    nodes.push(
      fitTextNode({
        id: `bs_sw_oklch_${idx}`,
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 12,
        locked: true,
        text: `${formatOklchLabel(sw.hex)} · Lc ${apcaVal}`,
        effectiveBgColor: "#ffffff",
        rect: { x: sx + 18, y: chipMetaY + chipMetaH - 26, w: swW - 36, h: 18 },
        style: {
          fontFamily: "Noto Sans Mono",
          fontSize: 11.5,
          minFontSize: 10,
          maxFontSize: 12,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.01,
          color: "#52525b",
          align: "left",
          maxLines: 1,
        },
      }).node
    );
  });

  // Footer
  nodes.push(
    fitTextNode({
      id: "bs_foot",
      type: "text",
      role: "footer",
      priority: 4,
      zIndex: 12,
      locked: true,
      text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.whatsapp ?? ""}  ·  ${brand.contact.city ?? ""}  ·  kroma-design.lat`,
      effectiveBgColor: paper,
      rect: { x: safeZone.left, y: height - safeZone.bottom - 18, w: innerW, h: 22 },
      style: {
        fontFamily: "Noto Sans Mono",
        fontSize: 13,
        minFontSize: 11,
        maxFontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.04,
        color: muted,
        align: "left",
        maxLines: 1,
      },
    }).node
  );

  return {
    schemaVersion: "1.1",
    sceneId: `brand_sheet_${brand.brandId}`,
    brandId: brand.brandId,
    brandVersion: brand.version,
    layoutId: "pentagram_brand_identity_sheet",
    format,
    polarity: "light",
    seed: 801,
    artboard: { width, height, bleedPx: 0, safeZone, backgroundColor: paper, paperGrain: 0.026 },
    grid: { kind: "12col", columns: 12, rows: 6, gutter: 24, margin: safeZone },
    nodes,
    metadata: {
      appliedRepairs: [],
      engineVersion: "0.8.0",
      createdAt: new Date().toISOString(),
    },
  };
}
