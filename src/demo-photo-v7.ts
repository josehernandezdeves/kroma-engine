/**
 * Suite Extendida de Fotos + Logos Ópticamente Normalizados (KRC v0.7 · P15–P20)
 */

import { join } from "node:path";
import {
  autoRepairScene,
  exportSceneAssets,
  generateToneRamp,
  pickTypographyForIndustry,
  type BrandDNA,
} from "./index.ts";
import {
  buildPhotoColorBlockSeamSquare,
  buildPhotoEditorialArchMenu,
  buildPhotoFilmFrame16x9,
  buildPhotoIndustrialSpecStory,
  buildPhotoKinfolkSplit,
  buildPhotoVignelliGrid,
} from "./layout/photoArchetypesV7.ts";

function makeBrand(
  id: string,
  name: string,
  industry: BrandDNA["industry"],
  primary: string,
  instagram: string,
  whatsapp: string,
  city: string
): BrandDNA {
  return {
    schemaVersion: "1.1",
    brandId: id,
    version: 1,
    name,
    industry,
    tone: "premium",
    palette: {
      primary,
      secondary: "#222222",
      accent: primary,
      neutralDark: "#141414",
      neutralLight: "#f4f0e7",
      ramps: {
        primary: generateToneRamp(primary),
        secondary: generateToneRamp("#222222"),
        accent: generateToneRamp(primary),
        neutral: generateToneRamp("#666666"),
      },
    },
    typography: pickTypographyForIndustry(industry),
    logos: [],
    style: {
      borderRadiusScale: 0,
      shadowStyle: "flat",
      motifFamily: "editorial",
      imageryTreatment: "natural",
      preferredPolarity: "light",
    },
    contact: { instagram, whatsapp, city },
    rules: { maxFontFamilies: 2, enforceApcaBody: 60, enforceApcaDisplay: 45 },
    updatedAt: new Date().toISOString(),
  };
}

const stock = (f: string) => join(process.cwd(), "assets/stock", f);
const logo = (f: string) => join(process.cwd(), "assets/logos", f);
const outDir = join(process.cwd(), "out/photo-campaigns");
const bcvRate = 54.85;
const bcvDate = "21/12/2026";

const runs = [
  {
    name: "p15-brava-arch-menu-4x5",
    scene: buildPhotoEditorialArchMenu({
      brand: makeBrand("brava-v7", "Brava Cocina", "gastronomia", "#b04324", "@bravacocina.ve", "+58 414-791-3340", "Pampatar"),
      photoPath: stock("wine.jpg"),
      sectionTitle: "Carta de\nVinos & Tapas",
      items: [
        { name: "Copa Malbec Reserva", description: "Mendoza, 12 meses en barrica de roble francés", priceUsd: 9 },
        { name: "Carpaccio de Pargo", description: "Aceite de oliva virgen, alcaparras y limón", priceUsd: 14 },
        { name: "Tabla de Quesos", description: "Manchego curado, brie, nueces y miel local", priceUsd: 18 },
        { name: "Croquetas de Jamón", description: "Bechamel cremosa y alioli de ajo rostizado", priceUsd: 11 },
      ],
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p16-sony-film-frame-16x9",
    scene: buildPhotoFilmFrame16x9({
      brand: makeBrand("sony-film", "Sony Alpha", "tecnologia", "#e69d35", "@sonyalpha", "+58 412-555-9100", "Caracas"),
      photoPath: stock("concert.jpg"),
      logoSvgPath: logo("sony-indigo.svg"),
      filmCode: "KROMA 400 · FRAME 36A · 35MM MONOCHROME",
      headline: "Sonido en blanco y negro.",
      caption: "Sesión acústica grabada en directo · Cupos limitados en estudio.",
      priceUsd: 25,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p17-ikea-vignelli-grid-4x5",
    scene: buildPhotoVignelliGrid({
      brand: makeBrand("ikea-vig", "IKEA", "retail", "#1540b5", "@ikea.design", "+58 414-555-6000", "Porlamar"),
      photoPath: stock("architecture.jpg"),
      logoSvgPath: logo("ikea-charcoal.svg"),
      kicker: "ARQUITECTURA INTERIOR · 2026",
      headline: "Espacios que\nrespiran.",
      priceUsd: 199,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p18-zara-colorblock-1x1",
    scene: buildPhotoColorBlockSeamSquare({
      brand: makeBrand("zara-cb", "Zara Home", "retail", "#b53f24", "@zarahome", "+58 414-555-3000", "Costa Azul"),
      photoPath: stock("skincare.jpg"),
      logoSvgPath: logo("zara-ink.svg"),
      headline: "Esencia\nde Verano",
      subheadline: "Fragancias botánicas y cuidado corporal de edición limitada.",
      priceUsd: 44,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p19-nike-industrial-story-9x16",
    scene: buildPhotoIndustrialSpecStory({
      brand: makeBrand("nike-ind", "Nike Lab", "retail", "#111111", "@nikelab", "+58 424-555-4000", "Porlamar"),
      photoPath: stock("sneaker.jpg"),
      logoSvgPath: logo("nike-white.svg"),
      quoteTag: '"LIMITED DROP 2026"',
      headline: "AIR FREE\nCRIMSON",
      specLines: [
        'SPEC // "UPPER FLYKNIT RESPIRABLE"',
        'SOLE // "ESPUMA REACTIVA ULTRALIGERA"',
        'SIZE // "EU 38 – 45 EN TIENDA"',
      ],
      priceUsd: 120,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p20-ikea-kinfolk-split-4x5",
    scene: buildPhotoKinfolkSplit({
      brand: makeBrand("ikea-kf", "IKEA", "retail", "#1d1c1a", "@ikea.design", "+58 414-555-6000", "Porlamar"),
      photoPath: stock("espresso2.jpg"),
      logoSvgPath: logo("ikea-charcoal.svg"),
      issueTag: "RITUAL DE MAÑANA · N° 09",
      headline: "La calma del\nprimer café.",
      body: "Cerámica artesanal de gres mate y cristalería escandinava para tu mesa diaria.",
      priceUsd: 34,
      bcvRate,
      bcvDate,
    }),
  },
];

for (const run of runs) {
  const { scene, report, repairs } = autoRepairScene(run.scene, 2);
  exportSceneAssets({
    scene,
    outDir,
    fileBaseName: run.name,
    pngScale: 1.2,
  });
  console.log(
    `[${run.name}] format=${scene.format} score=${report.score}/100 passed=${report.passed} collisions=${report.metrics.collisionCount} safe=${report.metrics.safeZoneViolations} minAPCA=${report.metrics.minApcaLc} minWCAG=${report.metrics.minWcagRatio}:1 repairs=${repairs.length}`
  );
  if (report.defects.length > 0) {
    console.log(
      "  defects:",
      report.defects.map((d) => `${d.code}:${d.nodeIds.join("+")}`).join(", ")
    );
  }
}
