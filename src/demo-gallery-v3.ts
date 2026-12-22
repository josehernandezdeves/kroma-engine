/**
 * Galería v0.3 — 4 Nuevos Movimientos de Diseño Gráfico (8 estilos totales en KRC)
 * Risograph Overprint · Art Deco 1920s · Bauhaus Constructivista · Editorial Japonés "Ma" (IG Story 9:16)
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
  buildArtDecoNightlifePoster,
  buildBauhausConstructivistPoster,
  buildJapaneseMaStory,
  buildRisographOverprintPoster,
} from "./layout/archetypesV3.ts";

function quickBrand(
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

const outDir = join(process.cwd(), "out/gallery");
const bcvRate = 54.85;
const bcvDate = "21/12/2026";

// 5. RISOGRAPH OVERPRINT — Playa Sonora Fest (Indie Music & Craft Beer)
const sonora = quickBrand(
  "playa-sonora",
  "Playa Sonora",
  "eventos",
  "#1a3fc4",
  "@playasonora.ve",
  "+58 412-901-4455",
  "Playa El Agua"
);
const risoScene = buildRisographOverprintPoster({
  brand: sonora,
  editionTag: "EDICIÓN N° 07 · VINILO & CRAFT",
  headline: "SUNSET\nSESSIONS",
  subheadline: "DJs en vinilo, cerveza artesanal y cocina de fuego frente al mar.",
  dateLine: "SÁB 26 DIC · 5:00 PM",
  venueLine: "TERRAZA NORTE · PLAYA EL AGUA",
  priceUsd: 12,
  bcvRate,
  bcvDate,
  seed: 505,
});

// 6. ART DECO NIGHTLIFE — Velvet Room Lounge (Cocktail Bar)
const velvet = quickBrand(
  "velvet-room",
  "The Velvet Room",
  "gastronomia",
  "#cfa24a",
  "@velvetroom.mgta",
  "+58 414-882-0019",
  "Pampatar"
);
const artDecoScene = buildArtDecoNightlifePoster({
  brand: velvet,
  kicker: "NOCHE DE JAZZ & COCTELERÍA DE AUTOR",
  headline: "GRAN GALA\nDE INVIERNO",
  subtitle: "Cuarteto de jazz en vivo y carta exclusiva de destilados",
  highlights: [
    "Viernes 26 de Diciembre · Desde las 8:00 PM",
    "Bienvenida con Negroni o Champagne Brut",
    "Dress Code: Elegante · Cupos Limitados",
  ],
  priceUsd: 35,
  priceLabel: "RESERVA POR PERSONA",
  bcvRate,
  bcvDate,
  seed: 606,
});

// 7. BAUHAUS CONSTRUCTIVISM — Taller Forma (Diseño / Yoga / Pilates Boutique)
const forma = quickBrand(
  "taller-forma",
  "taller forma",
  "fitness",
  "#cc271d",
  "@tallerforma.ve",
  "+58 424-712-3300",
  "Costa Azul"
);
const bauhausScene = buildBauhausConstructivistPoster({
  brand: forma,
  headline: "pilates +\nmovimiento",
  subheadline: "Plan mensual de 12 clases en grupos reducidos de máximo 6 personas.",
  spineText: "TEMPORADA 2026 · INSCRIPCIONES ABIERTAS",
  details: "Lunes a Sábado · 7:00 am – 7:00 pm\nPrimera clase diagnóstica incluida",
  priceUsd: 60,
  bcvRate,
  bcvDate,
  seed: 707,
});

// 8. JAPANESE EDITORIAL "MA" — IG STORY 9:16 — Kōbō Sushi & Matcha Bar
const kobo = quickBrand(
  "kobo-bar",
  "Kōbō Bar",
  "gastronomia",
  "#c42820",
  "@kobobar.mgta",
  "+58 412-650-8812",
  "Pampatar"
);
const jpStoryScene = buildJapaneseMaStory({
  brand: kobo,
  verticalTitle: "OMAKASE",
  indexNumber: "04",
  headline: "Diez tiempos\nde pesca local.",
  body: "Barra íntima de 8 puestos.\nPargo, atún aleta amarilla y\nmatcha ceremonial de Uji.",
  hankoText: "匠",
  priceUsd: 42,
  bcvRate,
  bcvDate,
  seed: 808,
});

const runs = [
  { name: "05-risograph-playa-sonora", scene: risoScene },
  { name: "06-artdeco-velvet-room", scene: artDecoScene },
  { name: "07-bauhaus-taller-forma", scene: bauhausScene },
  { name: "08-japanese-ma-story-9x16", scene: jpStoryScene },
];

for (const run of runs) {
  const { scene, report, repairs } = autoRepairScene(run.scene, 2);
  exportSceneAssets({
    scene,
    outDir,
    fileBaseName: run.name,
    pngScale: 1.4,
  });
  console.log(
    `[${run.name}] score=${report.score}/100 passed=${report.passed} collisions=${report.metrics.collisionCount} safe=${report.metrics.safeZoneViolations} minAPCA=${report.metrics.minApcaLc} minWCAG=${report.metrics.minWcagRatio}:1 repairs=${repairs.length}`
  );
  if (report.defects.length > 0) {
    console.log(
      "  defects:",
      report.defects.map((d) => `${d.code}:${d.nodeIds.join("+")}`).join(", ")
    );
  }
}
