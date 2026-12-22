/**
 * Kroma Prisma Engine (v1.1) — Seamless Multi-Slide Instagram Carousel Engine
 * Construye carruseles editoriales de 3 a 8 láminas (1080×1350) con:
 *  - Continuidad visual real entre slides (líneas puente y geometrías que cruzan el borde)
 *  - Barra de progreso superior + paginación editorial consistente (01 / 05)
 *  - Ritmo narrativo asimétrico: Portada Gancho -> Contenido/Platos -> Cierre CTA + BCV
 */

import { join } from "node:path";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { QAReport, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { analyzePhotoSaliency, smartCropPhoto } from "../image/photoIntelligence.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { autoRepairScene } from "../qa/visualQaCritic.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

export interface CarouselSlideSpec {
  kind: "cover" | "feature" | "cta";
  kicker?: string;
  headline: string;
  body: string;
  highlightStat?: string;
  priceUsd?: number;
  photoPath?: string;
  ctaLabel?: string;
}

export interface CarouselInput {
  brand: BrandDNA;
  campaignTitle: string;
  bcvRate: number;
  bcvDate: string;
  slides: CarouselSlideSpec[];
  workDir: string;
}

export interface CarouselSlideResult {
  index: number; // 1-based
  total: number;
  kind: CarouselSlideSpec["kind"];
  scene: SceneGraph;
  qaReport: QAReport;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Genera un carrusel continuo multi-slide con continuidad matemática entre bordes.
 */
export function buildSeamlessCarousel(input: CarouselInput): CarouselSlideResult[] {
  const profile = FORMAT_PROFILES.ig_post_portrait;
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = input.brand;
  const total = input.slides.length;

  const primLch = hexToOklch(brand.palette.primary);
  const darkInk = oklchToHex({ l: 0.15, c: Math.min(0.03, primLch.c * 0.35), h: primLch.h });
  const warmPaper = oklchToHex({ l: 0.965, c: 0.012, h: primLch.h });
  const accentSolid = oklchToHex({
    l: Math.min(0.46, Math.max(0.32, primLch.l)),
    c: Math.min(0.16, Math.max(0.09, primLch.c)),
    h: primLch.h,
  });

  // Coordenada Y compartida para la línea puente continua entre TODAS las láminas
  const bridgeLineY = height - safeZone.bottom - 76;
  // Coordenada Y compartida para el círculo puente que cruza los cortes
  const bridgeCircleY = 390;
  const bridgeCircleR = 135;

  const results: CarouselSlideResult[] = [];

  for (let i = 0; i < total; i++) {
    const spec = input.slides[i]!;
    const slideNum = i + 1;
    const isFirst = i === 0;
    const isLast = i === total - 1;

    // Alternar polaridad con intención editorial:
    // Portada oscura/foto -> Slides impares papel cálido -> Slides pares tinta oscura -> Cierre oscuro elegante
    const isDark = spec.kind === "cover" || spec.kind === "cta" || i % 2 === 0;
    const bgHex = isDark ? darkInk : warmPaper;
    const fgHex = ensureReadableForeground(isDark ? "#faf9f5" : "#151412", bgHex, 75).color;
    const mutedHex = ensureReadableForeground(isDark ? "#cfc8be" : "#5a534a", bgHex, 52).color;
    const accentFg = ensureReadableForeground(
      isDark ? brand.palette.secondary : brand.palette.primary,
      bgHex,
      58
    ).color;

    const nodes: SceneNode[] = [];

    // 1. Barra de progreso continua arriba (muestra avance real 1/N .. N/N)
    const progW = Math.round((innerW * slideNum) / total);
    nodes.push({
      id: `car_prog_track_${slideNum}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 8,
      shape: "rect",
      rect: { x: safeZone.left, y: safeZone.top - 22, w: innerW, h: 3 },
      fill: mutedHex,
      opacity: 0.25,
    });
    nodes.push({
      id: `car_prog_fill_${slideNum}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 9,
      shape: "rect",
      rect: { x: safeZone.left, y: safeZone.top - 22, w: progW, h: 3 },
      fill: accentFg,
    });

    // 2. Geometría puente (Bridge Circle) que sangra por los bordes entre slides consecutivos
    if (!isLast && spec.kind !== "cover") {
      nodes.push({
        id: `car_bridge_right_${slideNum}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "circle",
        rect: {
          x: width - bridgeCircleR,
          y: bridgeCircleY - bridgeCircleR,
          w: bridgeCircleR * 2,
          h: bridgeCircleR * 2,
        },
        stroke: accentFg,
        strokeWidth: 2,
        opacity: 0.22,
      });
    }
    if (!isFirst && !(i === 1 && input.slides[0]?.kind === "cover")) {
      nodes.push({
        id: `car_bridge_left_${slideNum}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "circle",
        rect: {
          x: -bridgeCircleR,
          y: bridgeCircleY - bridgeCircleR,
          w: bridgeCircleR * 2,
          h: bridgeCircleR * 2,
        },
        stroke: accentFg,
        strokeWidth: 2,
        opacity: 0.22,
      });
    }

    // 3. Línea guía continua (Leading Line) que cruza de borde a borde entre slides
    const lineX0 = isFirst ? safeZone.left : 0;
    const lineX1 = isLast ? width - safeZone.right : width;
    nodes.push({
      id: `car_leading_line_${slideNum}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 8,
      shape: "line",
      rect: { x: lineX0, y: bridgeLineY, w: lineX1 - lineX0, h: 2 },
      fill: accentFg,
      opacity: 0.45,
    });

    // 4. Cabecera editorial común: Marca a la izquierda + Paginación 01 / 05 a la derecha
    nodes.push(
      fitTextNode({
        id: `car_brand_${slideNum}`,
        type: "text",
        role: "kicker",
        priority: 4,
        zIndex: 12,
        rect: { x: safeZone.left, y: safeZone.top + 4, w: Math.round(innerW * 0.62), h: 32 },
        text: `${brand.name.toUpperCase()}  ·  ${input.campaignTitle.toUpperCase()}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 16,
          minFontSize: 13,
          maxFontSize: 18,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.12,
          color: spec.kind === "cover" ? "#faf9f5" : fgHex,
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    nodes.push(
      fitTextNode({
        id: `car_page_${slideNum}`,
        type: "text",
        role: "badge",
        priority: 4,
        zIndex: 12,
        rect: {
          x: width - safeZone.right - 140,
          y: safeZone.top + 4,
          w: 140,
          h: 32,
        },
        text: `${pad2(slideNum)} / ${pad2(total)}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 17,
          minFontSize: 14,
          maxFontSize: 19,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: spec.kind === "cover" ? "#faf9f5" : accentFg,
          align: "right",
          maxLines: 1,
        },
      }).node
    );

    // 5. Cuerpo específico según el tipo de lámina
    if (spec.kind === "cover") {
      // PORTADA GANCHO: foto full-bleed + scrim adaptativo + titular monumental
      if (spec.photoPath) {
        const sal = analyzePhotoSaliency(spec.photoPath);
        const cropPath = join(input.workDir, `${brand.brandId}_carousel_s${slideNum}.jpg`);
        smartCropPhoto({
          sourcePath: spec.photoPath,
          outPath: cropPath,
          targetWidth: width,
          targetHeight: height,
          focalPoint: sal.focalPoint,
          harmonizeHex: brand.palette.primary,
          harmonizeStrength: 0.06,
        });
        nodes.push({
          id: `car_cover_photo_${slideNum}`,
          type: "image",
          role: "product_photo",
          priority: 1,
          zIndex: 1,
          locked: true,
          assetId: `car_cover_photo_${slideNum}`,
          src: cropPath,
          fit: "cover",
          focalPoint: sal.focalPoint,
          rect: { x: 0, y: 0, w: width, h: height },
        });
        nodes.push({
          id: `car_cover_scrim_${slideNum}`,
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
              { offset: 0, color: darkInk, opacity: 0.65 },
              { offset: 0.35, color: darkInk, opacity: 0.18 },
              { offset: 0.62, color: darkInk, opacity: 0.58 },
              { offset: 1, color: darkInk, opacity: 0.92 },
            ],
          },
        });
      }

      if (spec.kicker) {
        nodes.push(
          fitTextNode({
            id: `car_cover_kicker_${slideNum}`,
            type: "text",
            role: "kicker",
            priority: 4,
            zIndex: 12,
            rect: { x: safeZone.left, y: 740, w: innerW, h: 36 },
            text: spec.kicker.toUpperCase(),
            style: {
              fontFamily: "Noto Sans",
              fontSize: 20,
              minFontSize: 16,
              maxFontSize: 22,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacingEm: 0.18,
              color: ensureReadableForeground(brand.palette.secondary, darkInk, 62).color,
              align: "left",
              maxLines: 1,
            },
          }).node
        );
      }

      nodes.push(
        fitTextNode({
          id: `car_cover_headline_${slideNum}`,
          type: "text",
          role: "headline",
          priority: 5,
          zIndex: 12,
          rect: { x: safeZone.left, y: 790, w: innerW, h: 210 },
          text: spec.headline,
          style: {
            fontFamily: "Noto Serif Display",
            fontSize: 92,
            minFontSize: 54,
            maxFontSize: 102,
            fontWeight: 700,
            fontStyle: "italic",
            lineHeight: 1.04,
            letterSpacingEm: -0.02,
            color: "#faf9f5",
            align: "left",
            maxLines: 2,
          },
        }).node
      );

      nodes.push(
        fitTextNode({
          id: `car_cover_body_${slideNum}`,
          type: "text",
          role: "subheadline",
          priority: 4,
          zIndex: 12,
          rect: { x: safeZone.left, y: 1018, w: innerW, h: 92 },
          text: spec.body,
          style: {
            fontFamily: "Noto Sans",
            fontSize: 28,
            minFontSize: 22,
            maxFontSize: 30,
            fontWeight: 400,
            lineHeight: 1.35,
            letterSpacingEm: 0.01,
            color: "#e6e0d6",
            align: "left",
            maxLines: 2,
          },
        }).node
      );
    } else if (spec.kind === "feature") {
      // LÁMINAS INTERMEDIAS: Ritmo editorial con número monumental, foto enmarcada o stat, y precio dual
      const hasPhoto = Boolean(spec.photoPath);
      const topY = safeZone.top + 86;

      // Numeral de capítulo editorial
      nodes.push(
        fitTextNode({
          id: `car_num_${slideNum}`,
          type: "text",
          role: "badge",
          priority: 4,
          zIndex: 11,
          rect: { x: safeZone.left, y: topY, w: 180, h: 110 },
          text: pad2(slideNum),
          style: {
            fontFamily: "Noto Serif Display",
            fontSize: 102,
            minFontSize: 72,
            maxFontSize: 108,
            fontWeight: 800,
            lineHeight: 0.95,
            letterSpacingEm: -0.03,
            color: accentFg,
            align: "left",
            maxLines: 1,
          },
        }).node
      );

      if (spec.kicker) {
        nodes.push(
          fitTextNode({
            id: `car_feat_kicker_${slideNum}`,
            type: "text",
            role: "kicker",
            priority: 4,
            zIndex: 11,
            rect: { x: safeZone.left + 190, y: topY + 34, w: innerW - 190, h: 36 },
            text: spec.kicker.toUpperCase(),
            style: {
              fontFamily: "Noto Sans",
              fontSize: 19,
              minFontSize: 15,
              maxFontSize: 21,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacingEm: 0.14,
              color: mutedHex,
              align: "left",
              maxLines: 1,
            },
          }).node
        );
      }

      if (hasPhoto && spec.photoPath) {
        const photoW = innerW;
        const photoH = 440;
        const photoY = topY + 132;
        const sal = analyzePhotoSaliency(spec.photoPath);
        const cropPath = join(input.workDir, `${brand.brandId}_carousel_s${slideNum}.jpg`);
        smartCropPhoto({
          sourcePath: spec.photoPath,
          outPath: cropPath,
          targetWidth: photoW,
          targetHeight: photoH,
          focalPoint: sal.focalPoint,
          harmonizeHex: brand.palette.primary,
          harmonizeStrength: 0.05,
        });
        nodes.push({
          id: `car_feat_photo_${slideNum}`,
          type: "image",
          role: "product_photo",
          priority: 2,
          zIndex: 5,
          assetId: `car_feat_photo_${slideNum}`,
          src: cropPath,
          fit: "cover",
          focalPoint: sal.focalPoint,
          rect: { x: safeZone.left, y: photoY, w: photoW, h: photoH },
        });

        // Titular y cuerpo debajo de la foto
        const textY = photoY + photoH + 40;
        nodes.push(
          fitTextNode({
            id: `car_feat_headline_${slideNum}`,
            type: "text",
            role: "headline",
            priority: 5,
            zIndex: 11,
            rect: { x: safeZone.left, y: textY, w: innerW, h: 120 },
            text: spec.headline,
            style: {
              fontFamily: "Noto Serif Display",
              fontSize: 58,
              minFontSize: 38,
              maxFontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacingEm: -0.015,
              color: fgHex,
              align: "left",
              maxLines: 2,
            },
          }).node
        );

        const bodyW = spec.priceUsd !== undefined ? Math.round(innerW * 0.62) : innerW;
        nodes.push(
          fitTextNode({
            id: `car_feat_body_${slideNum}`,
            type: "text",
            role: "body",
            priority: 4,
            zIndex: 11,
            rect: { x: safeZone.left, y: textY + 138, w: bodyW, h: 140 },
            text: spec.body,
            style: {
              fontFamily: "Noto Sans",
              fontSize: 28,
              minFontSize: 22,
              maxFontSize: 30,
              fontWeight: 400,
              lineHeight: 1.38,
              letterSpacingEm: 0,
              color: mutedHex,
              align: "left",
              maxLines: 3,
            },
          }).node
        );

        if (spec.priceUsd !== undefined) {
          const dual = formatDualPrice(spec.priceUsd, input.bcvRate, "exact_2dec");
          const pBoxW = Math.round(innerW * 0.34);
          const pBoxX = width - safeZone.right - pBoxW;
          const pBoxY = textY + 138;
          const pBoxFg = ensureReadableForeground("#faf9f5", accentSolid, 75).color;
          nodes.push({
            id: `car_price_bg_${slideNum}`,
            type: "shape",
            role: "decoration",
            priority: 3,
            zIndex: 8,
            shape: "rect",
            rect: { x: pBoxX, y: pBoxY, w: pBoxW, h: 132 },
            fill: accentSolid,
          });
          nodes.push(
            fitTextNode({
              id: `car_price_usd_${slideNum}`,
              type: "text",
              role: "price_primary",
              priority: 5,
              zIndex: 11,
              effectiveBgColor: accentSolid,
              rect: { x: pBoxX + 16, y: pBoxY + 18, w: pBoxW - 32, h: 62 },
              text: dual.usdText,
              style: {
                fontFamily: "Noto Serif Display",
                fontSize: 54,
                minFontSize: 36,
                maxFontSize: 58,
                fontWeight: 800,
                lineHeight: 1.0,
                letterSpacingEm: -0.02,
                color: pBoxFg,
                align: "center",
                maxLines: 1,
              },
            }).node
          );
          nodes.push(
            fitTextNode({
              id: `car_price_bs_${slideNum}`,
              type: "text",
              role: "price_secondary",
              priority: 5,
              zIndex: 11,
              effectiveBgColor: accentSolid,
              rect: { x: pBoxX + 16, y: pBoxY + 86, w: pBoxW - 32, h: 30 },
              text: dual.bsText,
              style: {
                fontFamily: "Noto Sans",
                fontSize: 20,
                minFontSize: 15,
                maxFontSize: 22,
                fontWeight: 700,
                lineHeight: 1.1,
                letterSpacingEm: 0.03,
                color: pBoxFg,
                align: "center",
                maxLines: 1,
              },
            }).node
          );
        }
      } else {
        // Lámina editorial tipográfica (Pull-Quote / Dato Monumental)
        if (spec.highlightStat) {
          nodes.push(
            fitTextNode({
              id: `car_stat_${slideNum}`,
              type: "text",
              role: "badge",
              priority: 5,
              zIndex: 11,
              rect: { x: safeZone.left, y: topY + 150, w: innerW, h: 190 },
              text: spec.highlightStat,
              style: {
                fontFamily: "Noto Sans",
                fontSize: 156,
                minFontSize: 96,
                maxFontSize: 168,
                fontWeight: 800,
                lineHeight: 0.95,
                letterSpacingEm: -0.04,
                color: accentFg,
                align: "left",
                maxLines: 1,
              },
            }).node
          );
        }

        const headY = spec.highlightStat ? topY + 370 : topY + 210;
        nodes.push(
          fitTextNode({
            id: `car_feat_headline_${slideNum}`,
            type: "text",
            role: "headline",
            priority: 5,
            zIndex: 11,
            rect: { x: safeZone.left, y: headY, w: innerW, h: 200 },
            text: spec.headline,
            style: {
              fontFamily: "Noto Serif Display",
              fontSize: 74,
              minFontSize: 48,
              maxFontSize: 82,
              fontWeight: 700,
              fontStyle: "italic",
              lineHeight: 1.06,
              letterSpacingEm: -0.02,
              color: fgHex,
              align: "left",
              maxLines: 3,
            },
          }).node
        );

        nodes.push(
          fitTextNode({
            id: `car_feat_body_${slideNum}`,
            type: "text",
            role: "body",
            priority: 4,
            zIndex: 11,
            rect: { x: safeZone.left, y: headY + 230, w: innerW, h: 200 },
            text: spec.body,
            style: {
              fontFamily: "Noto Sans",
              fontSize: 34,
              minFontSize: 24,
              maxFontSize: 36,
              fontWeight: 400,
              lineHeight: 1.4,
              letterSpacingEm: 0,
              color: mutedHex,
              align: "left",
              maxLines: 4,
            },
          }).node
        );
      }
    } else {
      // LÁMINA DE CIERRE / CTA: centrada, respirable, con botón CTA y contacto + BCV
      const ctaBtnBg = accentSolid;
      const ctaBtnFg = ensureReadableForeground("#faf9f5", ctaBtnBg, 75).color;

      nodes.push(
        fitTextNode({
          id: `car_cta_kicker_${slideNum}`,
          type: "text",
          role: "kicker",
          priority: 4,
          zIndex: 11,
          rect: { x: safeZone.left, y: 260, w: innerW, h: 36 },
          text: (spec.kicker ?? "RESERVA HOY").toUpperCase(),
          style: {
            fontFamily: "Noto Sans",
            fontSize: 20,
            minFontSize: 16,
            maxFontSize: 22,
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacingEm: 0.18,
            color: accentFg,
            align: "center",
            maxLines: 1,
          },
        }).node
      );

      nodes.push(
        fitTextNode({
          id: `car_cta_headline_${slideNum}`,
          type: "text",
          role: "headline",
          priority: 5,
          zIndex: 11,
          rect: { x: safeZone.left, y: 330, w: innerW, h: 240 },
          text: spec.headline,
          style: {
            fontFamily: "Noto Serif Display",
            fontSize: 88,
            minFontSize: 54,
            maxFontSize: 96,
            fontWeight: 700,
            fontStyle: "italic",
            lineHeight: 1.05,
            letterSpacingEm: -0.02,
            color: fgHex,
            align: "center",
            maxLines: 3,
          },
        }).node
      );

      nodes.push(
        fitTextNode({
          id: `car_cta_body_${slideNum}`,
          type: "text",
          role: "subheadline",
          priority: 4,
          zIndex: 11,
          rect: { x: safeZone.left + 40, y: 600, w: innerW - 80, h: 150 },
          text: spec.body,
          style: {
            fontFamily: "Noto Sans",
            fontSize: 32,
            minFontSize: 22,
            maxFontSize: 34,
            fontWeight: 400,
            lineHeight: 1.4,
            letterSpacingEm: 0,
            color: mutedHex,
            align: "center",
            maxLines: 3,
          },
        }).node
      );

      // Botón CTA sólido
      const btnW = 540;
      const btnH = 88;
      const btnX = Math.round((width - btnW) / 2);
      const btnY = 810;
      nodes.push({
        id: `car_cta_btn_bg_${slideNum}`,
        type: "shape",
        role: "decoration",
        priority: 3,
        zIndex: 8,
        shape: "rect",
        rect: { x: btnX, y: btnY, w: btnW, h: btnH },
        fill: ctaBtnBg,
      });
      nodes.push(
        fitTextNode({
          id: `car_cta_btn_text_${slideNum}`,
          type: "text",
          role: "cta",
          priority: 5,
          zIndex: 11,
          effectiveBgColor: ctaBtnBg,
          rect: { x: btnX + 24, y: btnY + 24, w: btnW - 48, h: 42 },
          text: (spec.ctaLabel ?? `ESCRÍBENOS AL ${brand.contact.whatsapp ?? "DM"}`).toUpperCase(),
          style: {
            fontFamily: "Noto Sans",
            fontSize: 22,
            minFontSize: 16,
            maxFontSize: 24,
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacingEm: 0.1,
            color: ctaBtnFg,
            align: "center",
            maxLines: 1,
          },
        }).node
      );

      // Contacto destacado
      nodes.push(
        fitTextNode({
          id: `car_cta_contact_${slideNum}`,
          type: "text",
          role: "body",
          priority: 4,
          zIndex: 11,
          rect: { x: safeZone.left, y: 948, w: innerW, h: 44 },
          text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.whatsapp ?? ""}`.trim(),
          style: {
            fontFamily: "Noto Sans",
            fontSize: 22,
            minFontSize: 16,
            maxFontSize: 24,
            fontWeight: 600,
            lineHeight: 1.2,
            letterSpacingEm: 0.04,
            color: fgHex,
            align: "center",
            maxLines: 1,
          },
        }).node
      );
    }

    // 6. Pie común debajo de la línea puente: Contacto / BCV a la izquierda + "DESLIZA →" a la derecha
    const footY = bridgeLineY + 22;
    nodes.push(
      fitTextNode({
        id: `car_footer_left_${slideNum}`,
        type: "text",
        role: isLast ? "bcv_stamp" : "footer",
        priority: 3,
        zIndex: 12,
        rect: { x: safeZone.left, y: footY, w: Math.round(innerW * 0.62), h: 32 },
        text: isLast
          ? buildBcvStamp(input.bcvRate, input.bcvDate)
          : `${brand.contact.instagram ?? brand.name}  ·  ${brand.contact.city ?? ""}`.trim(),
        style: {
          fontFamily: "Noto Sans",
          fontSize: 17,
          minFontSize: 14,
          maxFontSize: 19,
          fontWeight: 500,
          lineHeight: 1.1,
          letterSpacingEm: 0.03,
          color: spec.kind === "cover" ? "#e6e0d6" : mutedHex,
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    nodes.push(
      fitTextNode({
        id: `car_footer_right_${slideNum}`,
        type: "text",
        role: "footer",
        priority: 3,
        zIndex: 12,
        rect: {
          x: width - safeZone.right - Math.round(innerW * 0.34),
          y: footY,
          w: Math.round(innerW * 0.34),
          h: 32,
        },
        text: isLast ? "GUARDA & COMPARTE ★" : "DESLIZA  →",
        style: {
          fontFamily: "Noto Sans",
          fontSize: 18,
          minFontSize: 14,
          maxFontSize: 20,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: spec.kind === "cover" ? "#faf9f5" : accentFg,
          align: "right",
          maxLines: 1,
        },
      }).node
    );

    const rawScene: SceneGraph = {
      schemaVersion: "1.0",
      sceneId: `kroma_carousel_${brand.brandId}_s${pad2(slideNum)}`,
      brandId: brand.brandId,
      brandVersion: brand.version,
      layoutId: `seamless_carousel_${spec.kind}`,
      format: "ig_post_portrait",
      polarity: isDark ? "dark" : "light",
      seed: 1120 + slideNum,
      artboard: {
        width,
        height,
        backgroundColor: bgHex,
        safeZone,
        grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
      },
      nodes,
      metadata: {
        createdAt: new Date().toISOString(),
        bcvRate: input.bcvRate,
        bcvDate: input.bcvDate,
      },
    };

    const repaired = autoRepairScene(rawScene, 2);
    results.push({
      index: slideNum,
      total,
      kind: spec.kind,
      scene: repaired.scene,
      qaReport: repaired.report,
    });
  }

  return results;
}
