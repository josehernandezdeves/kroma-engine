/**
 * Galería de Verificación Multi-Estilo — Kroma Render Core v0.2
 * Genera 4 piezas completamente distintas (4 marcas reales ficticias, 4 paletas,
 * 4 lenguajes gráficos, CERO colores de Kroma / CERO tarjetas SaaS IA).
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
  buildEditorialPaperMenu,
  buildLuxuryEditorialArch,
  buildNeoBrutalistCafePoster,
  buildSwissPosterPromo,
} from "./layout/archetypes.ts";

function makeBrand(spec: {
  id: string;
  name: string;
  industry: BrandDNA["industry"];
  tone: BrandDNA["tone"];
  primary: string;
  secondary: string;
  accent: string;
  neutralDark: string;
  neutralLight: string;
  instagram: string;
  whatsapp: string;
  city: string;
  address?: string;
}): BrandDNA {
  return {
    schemaVersion: "1.1",
    brandId: spec.id,
    version: 1,
    name: spec.name,
    industry: spec.industry,
    tone: spec.tone,
    palette: {
      primary: spec.primary,
      secondary: spec.secondary,
      accent: spec.accent,
      neutralDark: spec.neutralDark,
      neutralLight: spec.neutralLight,
      ramps: {
        primary: generateToneRamp(spec.primary),
        secondary: generateToneRamp(spec.secondary),
        accent: generateToneRamp(spec.accent),
        neutral: generateToneRamp(spec.neutralDark),
      },
    },
    typography: pickTypographyForIndustry(spec.industry),
    logos: [],
    style: {
      borderRadiusScale: 0,
      shadowStyle: "flat",
      motifFamily: "editorial",
      imageryTreatment: "natural",
      preferredPolarity: "light",
    },
    contact: {
      instagram: spec.instagram,
      whatsapp: spec.whatsapp,
      city: spec.city,
      address: spec.address,
    },
    rules: {
      maxFontFamilies: 2,
      enforceApcaBody: 60,
      enforceApcaDisplay: 45,
    },
    updatedAt: new Date().toISOString(),
  };
}

const outDir = join(process.cwd(), "out/gallery");
const bcvRate = 54.85;
const bcvDate = "21/12/2026";

// 1. SWISS POSTER — Bodegón La Esquina (Vermilion / Ink / Swiss Paper)
const bodegon = makeBrand({
  id: "bodegon-esquina",
  name: "Bodegón La Esquina",
  industry: "bodegon",
  tone: "urbano",
  primary: "#d9381e",
  secondary: "#1f1f1f",
  accent: "#f4c430",
  neutralDark: "#121212",
  neutralLight: "#f4f0e6",
  instagram: "@bodegonlaesquina",
  whatsapp: "+58 412-880-1122",
  city: "Porlamar",
  address: "Av. Santiago Mariño · Porlamar",
});

const swissScene = buildSwissPosterPromo({
  brand: bodegon,
  kicker: "VIERNES DE CAVA",
  heroStat: "2×1",
  headline: "En vinos tintos seleccionados de reserva.",
  body: "Llévate 2 botellas de nuestra cava chilena y argentina al precio de una. Válido en tienda física y delivery en toda la isla.",
  priceUsd: 18,
  bcvRate,
  bcvDate,
  schedule: "Viernes y Sábado\n4:00 pm a 9:30 pm",
  seed: 101,
});

// 2. EDITORIAL PAPER MENU — Brava Cocina (Cotton Paper / Espresso / Terracotta / Olive)
const brava = makeBrand({
  id: "brava-cocina",
  name: "Brava Cocina",
  industry: "gastronomia",
  tone: "artesanal",
  primary: "#b54526",
  secondary: "#586346",
  accent: "#b54526",
  neutralDark: "#1e1612",
  neutralLight: "#f6efe3",
  instagram: "@bravacocina.ve",
  whatsapp: "+58 414-791-3340",
  city: "Pampatar",
});

const editorialScene = buildEditorialPaperMenu({
  brand: brava,
  sectionTitle: "Carta de Temporada",
  subtitle: "Fuego lento, pesca del día y productos de la isla",
  items: [
    {
      name: "Tiradito de Pargo Rojo",
      description: "Aceite de ají dulce asado, cítricos frescos y sal marina de Coche",
      priceUsd: 15,
    },
    {
      name: "Pulpo a las Brasas",
      description: "Sobre cremoso de apio rostizado y gremolata de hierbas",
      priceUsd: 19,
    },
    {
      name: "Arroz Meloso Marinero",
      description: "Caldo corto de mariscos, calamares tiernos y alioli suave",
      priceUsd: 22,
    },
    {
      name: "Lomito al Carbón",
      description: "Mantequilla de ajo confitado y papas rústicas al romero",
      priceUsd: 24,
    },
    {
      name: "Tarta Vasca de Parchita",
      description: "Horneada al momento con reducción tibia de fruta local",
      priceUsd: 8,
    },
  ],
  bcvRate,
  bcvDate,
  seed: 202,
});

// 3. LUXURY ARCH — Aurea Atelier Estético (Alabaster / Charcoal / Champagne Gold / Sage)
const aurea = makeBrand({
  id: "aurea-atelier",
  name: "Aurea Atelier",
  industry: "estetica",
  tone: "minimalista",
  primary: "#9c7c48",
  secondary: "#657061",
  accent: "#9c7c48",
  neutralDark: "#1c1a18",
  neutralLight: "#f7f3ec",
  instagram: "@aurea.atelier",
  whatsapp: "+58 424-810-9904",
  city: "Costa Azul",
});

const luxuryScene = buildLuxuryEditorialArch({
  brand: aurea,
  seasonTag: "RITUALES DE DICIEMBRE",
  headline: "Piel luminosa,",
  italicWord: "sin prisa.",
  services: [
    {
      name: "Limpieza Facial Profunda",
      description: "Microdermoabrasión suave, hidratación y terapia LED regeneradora",
      priceUsd: 35,
    },
    {
      name: "Ritual Glow Vitamina C",
      description: "Velo de colágeno marino y masaje drenante facial de 60 min",
      priceUsd: 45,
    },
    {
      name: "Lifting de Pestañas & Cejas",
      description: "Diseño visagista, laminado nutritivo con queratina orgánica",
      priceUsd: 28,
    },
  ],
  bcvRate,
  bcvDate,
  seed: 303,
});

// 4. NEO-BRUTALIST CAFE POSTER — Sol & Grano (Forest / Ochre / Cream / Burnt Rust)
const solGrano = makeBrand({
  id: "sol-y-grano",
  name: "Sol & Grano",
  industry: "gastronomia",
  tone: "cercano",
  primary: "#f0b429",
  secondary: "#153226",
  accent: "#c4452b",
  neutralDark: "#153226",
  neutralLight: "#faf4e6",
  instagram: "@solygrano.cafe",
  whatsapp: "+58 412-304-7788",
  city: "La Asunción",
});

const cafeScene = buildNeoBrutalistCafePoster({
  brand: solGrano,
  badgeTop: "COMBO MAÑANERO",
  headline: "Café de Origen\n+ Croissant",
  subheadline: "Tueste artesanal venezolano recién molido cada mañana.",
  comboItems: [
    "Flat White o Latte 10oz (leche entera o almendra)",
    "Croissant de mantequilla horneado al alba",
    "Shot extra o sirope de papelón gratis",
  ],
  priceUsd: 7.5,
  bcvRate,
  bcvDate,
  hours: "Lunes a Domingo · 7:30 am – 11:30 am",
  seed: 404,
});

const runs = [
  { name: "01-swiss-bodegon", scene: swissScene },
  { name: "02-editorial-menu-brava", scene: editorialScene },
  { name: "03-luxury-aurea-atelier", scene: luxuryScene },
  { name: "04-neobrutalist-sol-y-grano", scene: cafeScene },
];

for (const run of runs) {
  const { scene, report, repairs } = autoRepairScene(run.scene, 2);
  const exp = exportSceneAssets({
    scene,
    outDir,
    fileBaseName: run.name,
    pngScale: 1.5,
  });
  console.log(
    `[${run.name}] score=${report.score}/100 passed=${report.passed} collisions=${report.metrics.collisionCount} safe=${report.metrics.safeZoneViolations} minAPCA=${report.metrics.minApcaLc} minWCAG=${report.metrics.minWcagRatio}:1 repairs=${repairs.length}`
  );
  if (report.defects.length > 0) {
    console.log("  defects:", report.defects.map((d) => `${d.code}:${d.nodeIds.join("+")}`).join(", "));
  }
}
