/**
 * Kroma Prisma Engine (v1.8) — Composable Design Grammar Modules ("Lego de Diseño")
 * Módulos interoperables verificados que pueden combinarse libremente en cualquier
 * formato y rubro: Header Module × SpecGrid Module × Pricing/BCV Module × Branded QR Footer Module.
 */

import type { BrandDNA } from "../contracts/brand.ts";
import type { SceneNode } from "../contracts/scene.ts";
import { buildBcvStamp } from "../pricing/bcvPricing.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { buildBrandedQrSvgInline } from "../vectors/qrGenerator.ts";

export interface HeaderModuleParams {
  idPrefix: string;
  brand: BrandDNA;
  kicker: string;
  x: number;
  y: number;
  w: number;
  titleColor: string;
  kickerColor: string;
  displayFont?: string;
  bodyFont?: string;
}

export function createEditorialHeaderModule(p: HeaderModuleParams): SceneNode[] {
  const displayFont = p.displayFont ?? "Noto Serif Display";
  const bodyFont = p.bodyFont ?? "Noto Sans";
  return [
    fitTextNode({
      id: `${p.idPrefix}_brand`,
      type: "text",
      role: "kicker",
      priority: 4,
      zIndex: 12,
      rect: { x: p.x, y: p.y, w: Math.round(p.w * 0.56), h: 34 },
      text: p.brand.name.toUpperCase(),
      style: {
        fontFamily: displayFont,
        fontSize: 26,
        minFontSize: 18,
        maxFontSize: 30,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.14,
        color: p.titleColor,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: `${p.idPrefix}_kicker`,
      type: "text",
      role: "badge",
      priority: 4,
      zIndex: 12,
      rect: { x: p.x + Math.round(p.w * 0.58), y: p.y + 4, w: Math.round(p.w * 0.42), h: 28 },
      text: p.kicker.toUpperCase(),
      style: {
        fontFamily: bodyFont,
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 18,
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacingEm: 0.16,
        color: p.kickerColor,
        align: "right",
        maxLines: 1,
      },
    }).node,
  ];
}

export interface SpecStripItem {
  value: string;
  label: string;
}

/** Grilla horizontal modular de especificaciones técnicas (m², Hab, Baños, Tallas, etc.) */
export function createSpecStripModule(params: {
  idPrefix: string;
  items: SpecStripItem[];
  x: number;
  y: number;
  w: number;
  h: number;
  bgColor: string;
  valueColor: string;
  labelColor: string;
  dividerColor: string;
  displayFont?: string;
  bodyFont?: string;
}): SceneNode[] {
  const { idPrefix, items, x, y, w, h, bgColor, valueColor, labelColor, dividerColor } = params;
  const displayFont = params.displayFont ?? "Noto Serif Display";
  const bodyFont = params.bodyFont ?? "Noto Sans";
  const nodes: SceneNode[] = [
    {
      id: `${idPrefix}_strip_bg`,
      type: "shape",
      role: "decoration",
      priority: 2,
      zIndex: 6,
      shape: "rect",
      rect: { x, y, w, h },
      fill: bgColor,
      radius: 10,
    },
  ];

  const colW = Math.floor(w / Math.max(1, items.length));
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    const cx = x + i * colW;
    if (i > 0) {
      nodes.push({
        id: `${idPrefix}_sep_${i}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 7,
        shape: "line",
        rect: { x: cx, y: y + 18, w: 1, h: h - 36 },
        fill: dividerColor,
        opacity: 0.35,
      });
    }
    nodes.push(
      fitTextNode({
        id: `${idPrefix}_val_${i}`,
        type: "text",
        role: "badge",
        priority: 4,
        zIndex: 10,
        effectiveBgColor: bgColor,
        rect: { x: cx + 10, y: y + 16, w: colW - 20, h: 42 },
        text: it.value,
        style: {
          fontFamily: displayFont,
          fontSize: 34,
          minFontSize: 22,
          maxFontSize: 38,
          fontWeight: 700,
          lineHeight: 1.05,
          letterSpacingEm: -0.01,
          color: valueColor,
          align: "center",
          maxLines: 1,
        },
      }).node
    );
    nodes.push(
      fitTextNode({
        id: `${idPrefix}_lbl_${i}`,
        type: "text",
        role: "body",
        priority: 3,
        zIndex: 10,
        effectiveBgColor: bgColor,
        rect: { x: cx + 10, y: y + 62, w: colW - 20, h: 24 },
        text: it.label.toUpperCase(),
        style: {
          fontFamily: bodyFont,
          fontSize: 13,
          minFontSize: 11,
          maxFontSize: 15,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.12,
          color: labelColor,
          align: "center",
          maxLines: 1,
        },
      }).node
    );
  }
  return nodes;
}

/** Módulo de Pie de Página con Código QR Vectorial Escaneable + CTA + Contacto + BCV */
export function createQrFooterModule(params: {
  idPrefix: string;
  brand: BrandDNA;
  qrPayload: string;
  qrCtaTitle: string;
  qrCtaSub: string;
  x: number;
  y: number;
  w: number;
  qrSize?: number;
  fgColor: string;
  mutedColor: string;
  accentColor: string;
  bcvRate?: number;
  bcvDate?: string;
  bodyFont?: string;
}): SceneNode[] {
  const qrSize = params.qrSize ?? 116;
  const bodyFont = params.bodyFont ?? "Noto Sans";
  const initials = params.brand.name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const qrSvg = buildBrandedQrSvgInline({
    payload: params.qrPayload,
    sizePx: qrSize,
    fgColor: "#141210",
    bgColor: "#ffffff",
    accentColor: params.brand.palette.primary,
    monogram: initials,
  });

  const textW = params.w - qrSize - 26;
  const nodes: SceneNode[] = [
    {
      id: `${params.idPrefix}_rule`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 5,
      shape: "line",
      rect: { x: params.x, y: params.y - 18, w: params.w, h: 1 },
      fill: params.mutedColor,
      opacity: 0.3,
    },
    fitTextNode({
      id: `${params.idPrefix}_cta_title`,
      type: "text",
      role: "cta",
      priority: 4,
      zIndex: 12,
      rect: { x: params.x, y: params.y + 4, w: textW, h: 32 },
      text: params.qrCtaTitle.toUpperCase(),
      style: {
        fontFamily: bodyFont,
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacingEm: 0.1,
        color: params.accentColor,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: `${params.idPrefix}_cta_sub`,
      type: "text",
      role: "footer",
      priority: 3,
      zIndex: 12,
      rect: { x: params.x, y: params.y + 42, w: textW, h: 30 },
      text: params.qrCtaSub,
      style: {
        fontFamily: bodyFont,
        fontSize: 18,
        minFontSize: 14,
        maxFontSize: 20,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacingEm: 0.02,
        color: params.fgColor,
        align: "left",
        maxLines: 1,
      },
    }).node,
    fitTextNode({
      id: `${params.idPrefix}_bcv`,
      type: "text",
      role: "bcv_stamp",
      priority: 4,
      zIndex: 12,
      rect: { x: params.x, y: params.y + 80, w: textW, h: 28 },
      text:
        params.bcvRate && params.bcvDate
          ? `${params.brand.contact.city ?? ""}  ·  ${buildBcvStamp(params.bcvRate, params.bcvDate)}`
          : `${params.brand.contact.instagram ?? ""}  ·  ${params.brand.contact.city ?? ""}`.trim(),
      style: {
        fontFamily: bodyFont,
        fontSize: 15,
        minFontSize: 12,
        maxFontSize: 17,
        fontWeight: 500,
        lineHeight: 1.1,
        letterSpacingEm: 0.02,
        color: params.mutedColor,
        align: "left",
        maxLines: 1,
      },
    }).node,
    {
      id: `${params.idPrefix}_qr`,
      type: "logo",
      role: "logo",
      priority: 5,
      zIndex: 14,
      variant: "full_color",
      src: "inline-qr",
      svgInline: qrSvg,
      aspectRatio: 1,
      rect: {
        x: params.x + params.w - qrSize,
        y: params.y - 2,
        w: qrSize,
        h: qrSize,
      },
    },
  ];

  return nodes;
}
