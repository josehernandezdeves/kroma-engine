/**
 * Kroma Prisma Engine (v0.8) — Studio Font Vault & Industry Profiler
 * Emparejamiento tipográfico curado con validación de glifos en español/moneda
 * y afinidad de estilos gráficos por rubro (conectado a los 38 arquetipos).
 */

import type {
  BrandTone,
  IndustryTag,
  MotifFamily,
  TypographyPairing,
} from "../contracts/brand.ts";

export interface IndustryDesignProfile {
  industry: IndustryTag;
  defaultTone: BrandTone;
  typography: TypographyPairing;
  motifFamily: MotifFamily;
  preferredPolarity: "dark" | "light" | "auto";
  recommendedStyles: string[];
  adjectives: [string, string, string];
  voiceExample: string;
}

export const INDUSTRY_PROFILES: Record<IndustryTag, IndustryDesignProfile> = {
  gastronomia: {
    industry: "gastronomia",
    defaultTone: "artesanal",
    typography: {
      displayFamily: "Noto Serif Display",
      displayWeights: [400, 700],
      bodyFamily: "Noto Serif",
      bodyWeights: [400, 600],
      modularRatio: 1.25,
      uppercaseTrackingEm: 0.16,
      displayTrackingEm: -0.015,
    },
    motifFamily: "editorial",
    preferredPolarity: "light",
    recommendedStyles: [
      "editorial_paper_menu",
      "photo_editorial_arch_menu_4x5",
      "mediterranean_azulejo",
      "neobrutalist_cafe_poster",
      "photo_japanese_ma_story",
    ],
    adjectives: ["Cálido", "Artesanal", "Apetitoso"],
    voiceExample: "Fuego lento, ingredientes frescos y hospitalidad sin pretensiones.",
  },
  bodegon: {
    industry: "bodegon",
    defaultTone: "urbano",
    typography: {
      displayFamily: "Nimbus Sans",
      displayWeights: [700, 900],
      bodyFamily: "Noto Sans Mono",
      bodyWeights: [500, 700],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.12,
      displayTrackingEm: -0.03,
    },
    motifFamily: "geometrico",
    preferredPolarity: "light",
    recommendedStyles: [
      "swiss_poster_promo",
      "photo_swiss_circle_1x1",
      "neobrutalist_cafe_poster",
      "newspaper_broadsheet",
    ],
    adjectives: ["Directo", "Confiable", "Dinámico"],
    voiceExample: "Precios claros, promos reales y entrega rápida en toda la isla.",
  },
  estetica: {
    industry: "estetica",
    defaultTone: "minimalista",
    typography: {
      displayFamily: "Noto Serif Display",
      displayWeights: [300, 400, 600],
      bodyFamily: "Noto Serif",
      bodyWeights: [400, 500],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.24,
      displayTrackingEm: -0.01,
    },
    motifFamily: "minimal",
    preferredPolarity: "light",
    recommendedStyles: [
      "luxury_editorial_arch",
      "photo_luxury_arch",
      "botanical_apothecary_print",
      "photo_kinfolk_split_4x5",
    ],
    adjectives: ["Sereno", "Luminoso", "Botánico"],
    voiceExample: "Cuidado consciente, precisión clínica y belleza sin prisa.",
  },
  hoteleria: {
    industry: "hoteleria",
    defaultTone: "premium",
    typography: {
      displayFamily: "Noto Serif Display",
      displayWeights: [400, 700],
      bodyFamily: "Noto Sans",
      bodyWeights: [400, 600],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.2,
      displayTrackingEm: -0.015,
    },
    motifFamily: "editorial",
    preferredPolarity: "light",
    recommendedStyles: [
      "midcentury_modern_poster",
      "mediterranean_azulejo",
      "photo_kinfolk_split_4x5",
      "art_deco_nightlife_poster",
    ],
    adjectives: ["Acogedor", "Costero", "Refinado"],
    voiceExample: "Hospitalidad frente al mar pensada en cada detalle.",
  },
  retail: {
    industry: "retail",
    defaultTone: "urbano",
    typography: {
      displayFamily: "Nimbus Sans Narrow",
      displayWeights: [700, 900],
      bodyFamily: "Noto Sans Mono",
      bodyWeights: [500, 700],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.14,
      displayTrackingEm: -0.02,
    },
    motifFamily: "geometrico",
    preferredPolarity: "light",
    recommendedStyles: [
      "photo_magazine_cover_a5",
      "photo_colorblock_seam_1x1",
      "scandinavian_catalog",
      "photo_industrial_spec_story",
    ],
    adjectives: ["Curado", "Contemporáneo", "Nítido"],
    voiceExample: "Diseño funcional, lanzamientos limitados y estética impecable.",
  },
  fitness: {
    industry: "fitness",
    defaultTone: "energico",
    typography: {
      displayFamily: "Nimbus Sans Narrow",
      displayWeights: [800, 900],
      bodyFamily: "Noto Sans Mono",
      bodyWeights: [600, 700],
      modularRatio: 1.414,
      uppercaseTrackingEm: 0.12,
      displayTrackingEm: -0.025,
    },
    motifFamily: "geometrico",
    preferredPolarity: "dark",
    recommendedStyles: [
      "photo_kinetic_sport",
      "kinetic_sport_stripes",
      "brutalist_concrete_typo",
      "photo_diagonal_cut_story",
      "bauhaus_constructivist",
    ],
    adjectives: ["Potente", "Cinético", "Disciplinado"],
    voiceExample: "Sin excusas. Constancia, técnica y resultados medibles.",
  },
  tecnologia: {
    industry: "tecnologia",
    defaultTone: "minimalista",
    typography: {
      displayFamily: "URW Gothic",
      displayWeights: [700],
      bodyFamily: "Noto Sans Mono",
      bodyWeights: [500, 700],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.14,
      displayTrackingEm: -0.02,
    },
    motifFamily: "geometrico",
    preferredPolarity: "dark",
    recommendedStyles: [
      "photo_billboard_16x9",
      "photo_film_frame_16x9",
      "citypop_80s_memphis",
      "swiss_poster_promo",
    ],
    adjectives: ["Preciso", "Vanguardista", "Limpio"],
    voiceExample: "Ingeniería clara y herramientas diseñadas para durar.",
  },
  eventos: {
    industry: "eventos",
    defaultTone: "energico",
    typography: {
      displayFamily: "Nimbus Sans Narrow",
      displayWeights: [700, 900],
      bodyFamily: "Noto Sans Mono",
      bodyWeights: [600, 700],
      modularRatio: 1.414,
      uppercaseTrackingEm: 0.14,
      displayTrackingEm: -0.02,
    },
    motifFamily: "geometrico",
    preferredPolarity: "dark",
    recommendedStyles: [
      "risograph_overprint_poster",
      "photo_duotone_bluenote_1x1",
      "art_deco_nightlife_poster",
      "pop_opart_60s",
      "tropical_modernism_latam",
    ],
    adjectives: ["Vibrante", "Inolvidable", "Cultural"],
    voiceExample: "Música, diseño y encuentros que se sienten desde el primer instante.",
  },
  salud: {
    industry: "salud",
    defaultTone: "formal",
    typography: {
      displayFamily: "Nimbus Sans",
      displayWeights: [700, 800],
      bodyFamily: "Noto Sans",
      bodyWeights: [400, 600],
      modularRatio: 1.25,
      uppercaseTrackingEm: 0.14,
      displayTrackingEm: -0.015,
    },
    motifFamily: "minimal",
    preferredPolarity: "light",
    recommendedStyles: [
      "scandinavian_catalog",
      "botanical_apothecary_print",
      "swiss_poster_promo",
    ],
    adjectives: ["Claro", "Confiable", "Humano"],
    voiceExample: "Atención profesional con información precisa y accesible.",
  },
  inmobiliaria: {
    industry: "inmobiliaria",
    defaultTone: "premium",
    typography: {
      displayFamily: "Noto Serif Display",
      displayWeights: [400, 700],
      bodyFamily: "Noto Sans",
      bodyWeights: [400, 600],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.18,
      displayTrackingEm: -0.015,
    },
    motifFamily: "minimal",
    preferredPolarity: "light",
    recommendedStyles: [
      "photo_vignelli_grid_4x5",
      "photo_billboard_16x9",
      "scandinavian_catalog",
      "luxury_editorial_arch",
    ],
    adjectives: ["Arquitectónico", "Sólido", "Exclusivo"],
    voiceExample: "Espacios bien pensados para invertir y vivir mejor.",
  },
  educacion: {
    industry: "educacion",
    defaultTone: "cercano",
    typography: {
      displayFamily: "URW Gothic",
      displayWeights: [700],
      bodyFamily: "Noto Sans",
      bodyWeights: [400, 600],
      modularRatio: 1.25,
      uppercaseTrackingEm: 0.12,
      displayTrackingEm: -0.02,
    },
    motifFamily: "geometrico",
    preferredPolarity: "light",
    recommendedStyles: [
      "bauhaus_constructivist",
      "swiss_poster_promo",
      "newspaper_broadsheet",
    ],
    adjectives: ["Didáctico", "Inspirador", "Estructurado"],
    voiceExample: "Aprendizaje práctico con método claro y resultados reales.",
  },
  general: {
    industry: "general",
    defaultTone: "cercano",
    typography: {
      displayFamily: "Nimbus Sans",
      displayWeights: [700, 900],
      bodyFamily: "Noto Sans",
      bodyWeights: [400, 600],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.14,
      displayTrackingEm: -0.02,
    },
    motifFamily: "geometrico",
    preferredPolarity: "light",
    recommendedStyles: [
      "swiss_poster_promo",
      "scandinavian_catalog",
      "photo_colorblock_seam_1x1",
    ],
    adjectives: ["Claro", "Versátil", "Honesto"],
    voiceExample: "Comunicación visual impecable y coherente en cada publicación.",
  },
};

export function getIndustryProfile(industry: IndustryTag): IndustryDesignProfile {
  return INDUSTRY_PROFILES[industry] ?? INDUSTRY_PROFILES.general;
}
