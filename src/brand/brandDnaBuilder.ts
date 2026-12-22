/**
 * Kroma Prisma Engine (v0.8) — Automatic Brand DNA Builder (`extract_brand_dna`)
 * Dado un logo real (PNG/JPG/WebP/SVG), nombre y rubro, construye un brand.json
 * completo, rescatando fondos sólidos, extrayendo paleta perceptual CIELAB/OKLCH
 * y asignando tipografía y estilos recomendados.
 */

import { join } from "node:path";
import type { BrandContact, BrandDNA, BrandTone, IndustryTag } from "../contracts/brand.ts";
import { getIndustryProfile } from "../typography/fontVault.ts";
import {
  buildPaletteFromClusters,
  extractDominantColors,
  rescueAndGenerateLogoVariants,
  type ExtractedColorCluster,
} from "./paletteExtractor.ts";

export interface ExtractBrandInput {
  brandId: string;
  name: string;
  tagline?: string;
  industry: IndustryTag;
  logoPath: string;
  tone?: BrandTone;
  contact: BrandContact;
  assetsOutDir: string;
}

export interface ExtractBrandResult {
  brand: BrandDNA;
  extractedClusters: ExtractedColorCluster[];
  hadSolidBackgroundRescued: boolean;
  recommendedStyles: string[];
}

export function extractBrandDNA(input: ExtractBrandInput): ExtractBrandResult {
  const profile = getIndustryProfile(input.industry);
  const scratchDir = join(input.assetsOutDir, "_scratch");

  // 1. Extraer colores dominantes en CIELAB + ΔE_00 (filtrando fondo sólido)
  const { clusters, hasSolidBackground } = extractDominantColors(
    input.logoPath,
    scratchDir,
    6
  );

  // 2. Construir BrandPalette completa con rampas OKLCH 50..950
  const palette = buildPaletteFromClusters(clusters);

  // 3. Rescatar logo (quitar fondo sólido si es JPG de WhatsApp) y generar 3 variantes
  const logos = rescueAndGenerateLogoVariants({
    logoPath: input.logoPath,
    outDir: input.assetsOutDir,
    brandId: input.brandId,
  });

  const brand: BrandDNA = {
    schemaVersion: "1.1",
    brandId: input.brandId,
    version: 1,
    name: input.name,
    tagline: input.tagline,
    industry: input.industry,
    tone: input.tone ?? profile.defaultTone,
    palette,
    typography: profile.typography,
    logos,
    style: {
      borderRadiusScale: profile.motifFamily === "minimal" ? 0 : 8,
      shadowStyle: "flat",
      motifFamily: profile.motifFamily,
      imageryTreatment: "natural",
      preferredPolarity: profile.preferredPolarity,
    },
    contact: input.contact,
    rules: {
      maxFontFamilies: 2,
      enforceApcaBody: 60,
      enforceApcaDisplay: 45,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    brand,
    extractedClusters: clusters,
    hadSolidBackgroundRescued: hasSolidBackground,
    recommendedStyles: profile.recommendedStyles,
  };
}
