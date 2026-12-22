/**
 * Kroma Prisma Engine (v2.4) — Multi-Language (ES/EN/PT) & Seasonal Campaign Generator
 * Genera campañas estacionales (San Valentín, Carnaval, Black Friday, Navidad) en
 * Español, Inglés o Portugués con moneda local LatAm y reflow automático vía Constraint Solver v2.0.
 */

import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { CanvasFormatId, SceneGraph } from "../contracts/scene.ts";
import { solveConstraintTreeToScene, type ConstraintStackNode } from "../layout/constraintSolver.ts";
import { formatLatamPrice, type CurrencyCode } from "../pricing/latamCurrency.ts";

export type SupportedLocale = "es" | "en" | "pt";
export type SeasonalEventId = "valentines" | "carnaval" | "mothers_day" | "black_friday" | "christmas";

interface LocaleCopy {
  kicker: string;
  headline: string;
  body: string;
  cta: string;
}

const SEASONAL_COPY: Record<SeasonalEventId, Record<SupportedLocale, LocaleCopy>> = {
  valentines: {
    es: {
      kicker: "EDICIÓN SAN VALENTÍN",
      headline: "Cena Romántica Frente al Mar",
      body: "Menú degustación para dos, copas de espumante de bienvenida y música acústica en terraza.",
      cta: "RESERVA TU MESA",
    },
    en: {
      kicker: "VALENTINE'S EDITION",
      headline: "Oceanfront Tasting Dinner for Two",
      body: "Chef's curated five-course menu, welcome sparkling wine, and live acoustic sunset session.",
      cta: "BOOK YOUR TABLE",
    },
    pt: {
      kicker: "EDIÇÃO DIA DOS NAMORADOS",
      headline: "Jantar Romântico à Beira-Mar",
      body: "Menu degustação para dois, taças de espumante de boas-vindas e música ao vivo no terraço.",
      cta: "RESERVE SUA MESA",
    },
  },
  black_friday: {
    es: {
      kicker: "BLACK FRIDAY · 48 HORAS",
      headline: "Hasta 40% OFF en Colección",
      body: "Descuentos directos en tienda y pedidos por WhatsApp con envíos a todo el país.",
      cta: "APROVECHA HOY",
    },
    en: {
      kicker: "BLACK FRIDAY · 48 HOURS",
      headline: "Up to 40% Off Studio Collection",
      body: "Direct storewide savings and instant WhatsApp checkout with nationwide delivery.",
      cta: "SHOP THE DROP",
    },
    pt: {
      kicker: "BLACK FRIDAY · 48 HORAS",
      headline: "Até 40% OFF na Coleção",
      body: "Descontos diretos na loja e pedidos rápidos pelo WhatsApp com entrega em todo o país.",
      cta: "APROVEITE HOJE",
    },
  },
  christmas: {
    es: {
      kicker: "NAVIDAD & FIN DE AÑO",
      headline: "Celebra la Temporada con Estilo",
      body: "Menú festivo especial, mesas para grupos y brindis de medianoche en nuestra terraza.",
      cta: "RESERVA GRUPOS",
    },
    en: {
      kicker: "HOLIDAY & NEW YEAR",
      headline: "Celebrate the Season by the Sea",
      body: "Festive tasting menu, private group tables, and midnight sparkling toast on the terrace.",
      cta: "RESERVE NOW",
    },
    pt: {
      kicker: "NATAL & RÉVEILLON",
      headline: "Celebre a Temporada em Grande Estilo",
      body: "Menu festivo especial, mesas para grupos e brinde à meia-noite em nosso terraço.",
      cta: "GARANTA SUA MESA",
    },
  },
  carnaval: {
    es: {
      kicker: "CARNAVAL EN LA ISLA",
      headline: "Sunset Sessions & Coctelería",
      body: "DJ en vivo toda la semana, 2×1 en cócteles tropicales y cocina fresca de la isla.",
      cta: "VIVE EL CARNAVAL",
    },
    en: {
      kicker: "ISLAND CARNIVAL",
      headline: "Sunset Sessions & Craft Cocktails",
      body: "Live vinyl DJs all week, 2-for-1 tropical cocktails, and fresh island coastal cuisine.",
      cta: "JOIN THE SUNSET",
    },
    pt: {
      kicker: "CARNAVAL NA ILHA",
      headline: "Sunset Sessions & Coquetelaria",
      body: "DJ ao vivo a semana toda, dose dupla de drinks tropicais e gastronomia fresca local.",
      cta: "VIVA O CARNAVAL",
    },
  },
  mothers_day: {
    es: {
      kicker: "DÍA DE LA MADRE",
      headline: "Un Homenaje Inolvidable para Mamá",
      body: "Almuerzo especial de autor, copa de cortesía y detalle floral para celebrar en familia.",
      cta: "RESERVAR ALMUERZO",
    },
    en: {
      kicker: "MOTHER'S DAY",
      headline: "An Unforgettable Tribute to Mom",
      body: "Signature family brunch, complimentary welcome glass, and curated floral gift.",
      cta: "BOOK BRUNCH",
    },
    pt: {
      kicker: "DIA DAS MÃES",
      headline: "Uma Homenagem Inesquecível",
      body: "Almoço especial autoral, taça de boas-vindas e presente floral para celebrar em família.",
      cta: "RESERVAR ALMOÇO",
    },
  },
};

export function buildSeasonalLocalizedPoster(params: {
  brand: BrandDNA;
  event: SeasonalEventId;
  locale: SupportedLocale;
  format?: CanvasFormatId;
  photoPath: string;
  amountBase: number;
  baseCurrency: CurrencyCode;
  localCurrency?: CurrencyCode;
  exchangeRate?: number;
  rateDate?: string;
}): SceneGraph {
  const copy = SEASONAL_COPY[params.event][params.locale];
  const price = formatLatamPrice({
    amountBase: params.amountBase,
    baseCurrency: params.baseCurrency,
    localCurrency: params.localCurrency,
    exchangeRate: params.exchangeRate,
    rateDate: params.rateDate,
  });

  const isDark = params.event === "black_friday" || params.event === "christmas";
  const primLch = hexToOklch(params.brand.palette.primary);
  const bg = isDark ? oklchToHex({ l: 0.14, c: 0.02, h: primLch.h }) : "#f8f5ef";
  const ink = ensureReadableForeground(isDark ? "#faf9f5" : "#151311", bg, 85).color;
  const muted = ensureReadableForeground(isDark ? "#cfc8be" : "#5e574e", bg, 54).color;
  const accent = ensureReadableForeground(
    isDark ? params.brand.palette.secondary : params.brand.palette.primary,
    bg,
    58
  ).color;
  const badgeBg = oklchToHex({
    l: Math.min(0.42, Math.max(0.28, primLch.l)),
    c: Math.min(0.15, primLch.c),
    h: primLch.h,
  });
  const badgeFg = ensureReadableForeground("#faf9f5", badgeBg, 78).color;

  const root: ConstraintStackNode = {
    id: "seas_root",
    kind: "vstack",
    gap: 22,
    children: [
      {
        id: "seas_hdr",
        kind: "hstack",
        gap: 16,
        alignItems: "center",
        children: [
          {
            id: "seas_brand",
            kind: "text",
            role: "kicker",
            flexGrow: 1,
            text: params.brand.name.toUpperCase(),
            style: {
              fontFamily: "Noto Serif Display",
              fontSize: 26,
              minFontSize: 18,
              maxFontSize: 30,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacingEm: 0.14,
              color: ink,
              align: "left",
              maxLines: 1,
            },
          },
          {
            id: "seas_kicker",
            kind: "text",
            role: "badge",
            widthFraction: 0.48,
            text: copy.kicker,
            style: {
              fontFamily: "Noto Sans",
              fontSize: 14,
              minFontSize: 12,
              maxFontSize: 17,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacingEm: 0.15,
              color: accent,
              align: "right",
              maxLines: 1,
            },
          },
        ],
      },
      {
        id: "seas_photo",
        kind: "image",
        role: "product_photo",
        src: params.photoPath,
        fit: "cover",
        radius: 12,
        flexGrow: 1,
        minHeight: 340,
      },
      {
        id: "seas_headline",
        kind: "text",
        role: "headline",
        priority: 5,
        text: copy.headline,
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 60,
          minFontSize: 38,
          maxFontSize: 68,
          fontWeight: 700,
          fontStyle: "italic",
          lineHeight: 1.06,
          letterSpacingEm: -0.02,
          color: ink,
          align: "left",
          maxLines: 2,
        },
      },
      {
        id: "seas_mid",
        kind: "hstack",
        gap: 24,
        alignItems: "center",
        children: [
          {
            id: "seas_body",
            kind: "text",
            role: "subheadline",
            flexGrow: 1,
            text: copy.body,
            style: {
              fontFamily: "Noto Sans",
              fontSize: 22,
              minFontSize: 16,
              maxFontSize: 24,
              fontWeight: 400,
              lineHeight: 1.4,
              letterSpacingEm: 0,
              color: muted,
              align: "left",
              maxLines: 4,
            },
          },
          {
            id: "seas_price_card",
            kind: "vstack",
            width: 280,
            gap: 6,
            padding: { top: 18, bottom: 18, left: 18, right: 18 },
            surface: { fill: badgeBg, radius: 10 },
            children: [
              {
                id: "seas_price_pri",
                kind: "text",
                role: "price_primary",
                priority: 5,
                effectiveBgColor: badgeBg,
                text: price.primaryText,
                style: {
                  fontFamily: "Noto Serif Display",
                  fontSize: 48,
                  minFontSize: 32,
                  maxFontSize: 54,
                  fontWeight: 800,
                  lineHeight: 1.0,
                  letterSpacingEm: -0.02,
                  color: badgeFg,
                  align: "center",
                  maxLines: 1,
                },
              },
              {
                id: "seas_price_sec",
                kind: "text",
                role: "price_secondary",
                priority: 4,
                hidden: !price.secondaryText,
                effectiveBgColor: badgeBg,
                text: price.secondaryText ?? "",
                style: {
                  fontFamily: "Noto Sans",
                  fontSize: 18,
                  minFontSize: 14,
                  maxFontSize: 20,
                  fontWeight: 700,
                  lineHeight: 1.1,
                  letterSpacingEm: 0.02,
                  color: badgeFg,
                  align: "center",
                  maxLines: 1,
                },
              },
            ],
          },
        ],
      },
      { id: "seas_rule", kind: "rule", color: muted, thickness: 1, opacity: 0.3 },
      {
        id: "seas_foot",
        kind: "hstack",
        gap: 14,
        children: [
          {
            id: "seas_cta",
            kind: "text",
            role: "cta",
            flexGrow: 1,
            text: `${copy.cta}  ·  ${params.brand.contact.instagram ?? ""}`.trim(),
            style: {
              fontFamily: "Noto Sans",
              fontSize: 16,
              minFontSize: 13,
              maxFontSize: 18,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacingEm: 0.04,
              color: ink,
              align: "left",
              maxLines: 1,
            },
          },
          {
            id: "seas_stamp",
            kind: "text",
            role: "bcv_stamp",
            widthFraction: 0.48,
            text: price.rateStamp ?? (params.brand.contact.city ?? ""),
            style: {
              fontFamily: "Noto Sans",
              fontSize: 14,
              minFontSize: 11,
              maxFontSize: 16,
              fontWeight: 500,
              lineHeight: 1.1,
              letterSpacingEm: 0.02,
              color: muted,
              align: "right",
              maxLines: 1,
            },
          },
        ],
      },
    ],
  };

  return solveConstraintTreeToScene({
    sceneId: `kroma_seasonal_${params.event}_${params.locale}`,
    brandId: params.brand.brandId,
    brandVersion: params.brand.version,
    layoutId: `seasonal_${params.event}_${params.locale}`,
    format: params.format ?? "ig_post_portrait",
    polarity: isDark ? "dark" : "light",
    backgroundColor: bg,
    paperGrain: 0.04,
    bcvRate: params.localCurrency === "VES" ? params.exchangeRate : undefined,
    bcvDate: params.rateDate,
    root,
  }).scene;
}
