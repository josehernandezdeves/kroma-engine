/**
 * Kroma Render Core (KRC) — Brand DNA Contract (brand.json)
 * Fuente de verdad de la identidad visual persistente de cada negocio.
 */

export interface OklchColor {
  /** Luminosidad perceptual: 0 (negro) a 1 (blanco) */
  l: number;
  /** Croma perceptual: 0 (acromático) a ~0.37 */
  c: number;
  /** Tono en grados: 0 a 360 */
  h: number;
  /** Alfa opcional: 0 a 1 */
  a?: number;
}

export type ToneStep = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;

export type ColorRamp = Record<ToneStep, string>; // hex #RRGGBB

export interface BrandPalette {
  primary: string;
  secondary: string;
  accent: string;
  neutralDark: string;
  neutralLight: string;
  semantic?: {
    promo?: string;
    success?: string;
    warning?: string;
    danger?: string;
  };
  /** Escalas tonales generadas en OKLCH y gamut-mapped a sRGB */
  ramps: {
    primary: ColorRamp;
    secondary: ColorRamp;
    accent: ColorRamp;
    neutral: ColorRamp;
  };
}

export type IndustryTag =
  | "gastronomia"
  | "bodegon"
  | "estetica"
  | "hoteleria"
  | "retail"
  | "salud"
  | "tecnologia"
  | "inmobiliaria"
  | "fitness"
  | "educacion"
  | "eventos"
  | "general";

export type BrandTone =
  | "cercano"
  | "premium"
  | "urbano"
  | "minimalista"
  | "energico"
  | "formal"
  | "artesanal";

export type MotifFamily = "geometrico" | "organico" | "editorial" | "minimal";

export type ShadowStyle = "flat" | "soft" | "elevated";

export interface TypographyPairing {
  displayFamily: string;
  displayWeights: number[];
  bodyFamily: string;
  bodyWeights: number[];
  /** Ratio modular: 1.2 menú denso, 1.333 post, 1.414 flyer hero */
  modularRatio: number;
  uppercaseTrackingEm: number;
  displayTrackingEm: number;
}

export interface LogoVariantAsset {
  id: string;
  variant: "full_color" | "mono_light" | "mono_dark" | "badge";
  /** URI o ruta local; en producción apunta a Supabase Storage */
  src: string;
  /** SVG inline opcional para exportación vectorial pura */
  svgInline?: string;
  aspectRatio: number;
  minWidthPx: number;
  clearSpaceFactor: number;
  sha256: string;
}

export interface BrandContact {
  whatsapp?: string;
  instagram?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
}

export interface BrandDNA {
  schemaVersion: "1.1";
  brandId: string;
  version: number;
  name: string;
  tagline?: string;
  industry: IndustryTag;
  tone: BrandTone;
  palette: BrandPalette;
  typography: TypographyPairing;
  logos: LogoVariantAsset[];
  style: {
    borderRadiusScale: number; // px base (ej. 12)
    shadowStyle: ShadowStyle;
    motifFamily: MotifFamily;
    imageryTreatment: "calido" | "frio" | "alto_contraste" | "natural";
    preferredPolarity: "dark" | "light" | "auto";
  };
  contact: BrandContact;
  rules: {
    forbiddenWords?: string[];
    maxFontFamilies: number;
    enforceApcaBody: number;
    enforceApcaDisplay: number;
  };
  updatedAt: string;
}
