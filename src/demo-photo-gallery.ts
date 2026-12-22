/**
 * Suite de Entrenamiento con Fotos de Stock + Logos de Marcas Famosas (KRC v0.5)
 * Genera 8 campañas reales con fotografía, clipPaths, scrims adaptativos y SVGs vectoriales.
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
  buildPhotoArtDecoGala,
  buildPhotoBrutalistSneaker,
  buildPhotoCityPopSony,
  buildPhotoJapaneseMaStory,
  buildPhotoKineticSportCampaign,
  buildPhotoLuxuryArch,
  buildPhotoNeoBrutalistCafe,
  buildPhotoScandinavianIkea,
} from "./layout/photoArchetypes.ts";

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
    name: "p01-nike-kinetic-run",
    scene: buildPhotoKineticSportCampaign({
      brand: makeBrand("nike", "Nike", "fitness", "#1b55f5", "@nikerunning", "+58 412-555-1000", "Caracas / Margarita"),
      photoPath: stock("runner.jpg"),
      logoSvgPath: logo("nike-white.svg"),
      kicker: "AIR ZOOM PEGASUS · 2026",
      headline: "ROMPE TU\nPROPIO RITMO",
      subheadline: "Amortiguación reactiva de doble cámara para tus 10K y medias maratones.",
      priceUsd: 135,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p02-starbucks-reserve-cafe",
    scene: buildPhotoNeoBrutalistCafe({
      brand: makeBrand("starbucks", "Starbucks Reserve", "gastronomia", "#133024", "@starbucksreserve", "+58 412-555-2000", "Pampatar"),
      photoPath: stock("coffee.jpg"),
      logoSvgPath: logo("starbucks-ink.svg"),
      badgeTop: "EDICIÓN DE ORIGEN",
      headline: "Flat White\n+ Croissant",
      description: "Grano lavado de altura recién molido cada mañana. Disponible en barra y para llevar.",
      priceUsd: 8.5,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p03-zara-beauty-arch",
    scene: buildPhotoLuxuryArch({
      brand: makeBrand("zara", "Zara Beauty", "estetica", "#967642", "@zarabeauty", "+58 414-555-3000", "Costa Azul"),
      photoPath: stock("skincare.jpg"),
      logoSvgPath: logo("zara-ink.svg"),
      seasonTag: "COLECCIÓN BOTÁNICA · 2026",
      headline: "Elixir de Luz",
      description: "Sérum hidratante con escualano vegetal y vitamina C pura para una piel radiante.",
      priceUsd: 38,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p04-nike-brutalist-drop",
    scene: buildPhotoBrutalistSneaker({
      brand: makeBrand("nike-drop", "Nike Free", "retail", "#0e0e0e", "@nikesportswear", "+58 424-555-4000", "Porlamar"),
      photoPath: stock("sneaker.jpg"),
      logoSvgPath: logo("nike-white.svg"),
      code: "DROP 04 · EDICIÓN LIMITADA",
      headline: "FREE FLYKNIT",
      modelSpec: "Upper de tejido Flyknit transpirable, mediasuela ultraligera y tracción urbana. Tallas 38 a 45 disponibles en tienda.",
      priceUsd: 120,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p05-sony-citypop-vinyl",
    scene: buildPhotoCityPopSony({
      brand: makeBrand("sony", "Sony Audio", "tecnologia", "#19244a", "@sonyaudio", "+58 412-555-5000", "Costa Azul"),
      photoPath: stock("vinyl.jpg"),
      logoSvgPath: logo("sony-indigo.svg"),
      catalogTag: "HI-FI ANALÓGICO · SERIE 1984",
      headline: "SONIDO PURO\nEN VINILO",
      subheadline: "Tornamesa Bluetooth de tracción directa con preamplificador Phono integrado y brazo de aluminio.",
      priceUsd: 249,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p06-ikea-scandi-lamp",
    scene: buildPhotoScandinavianIkea({
      brand: makeBrand("ikea", "IKEA", "retail", "#21201d", "@ikea.design", "+58 414-555-6000", "Porlamar"),
      photoPath: stock("lamp.jpg"),
      logoSvgPath: logo("ikea-charcoal.svg"),
      collectionTag: "CATÁLOGO HOGAR · N° 12",
      objectName: "Lámpara Solsken",
      description: "Iluminación cálida difusa con pantalla metálica minimalista para sala o estudio.",
      specs: [
        ["Dimensiones", "Ø 34 cm × H 46 cm"],
        ["Temperatura", "2700K · LED regulable"],
        ["Garantía", "2 años en tienda oficial"],
      ],
      priceUsd: 69,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p07-ferrari-artdeco-gala",
    scene: buildPhotoArtDecoGala({
      brand: makeBrand("ferrari", "Ferrari Club", "eventos", "#cfa24a", "@ferrariclub.ve", "+58 412-555-7000", "Pampatar"),
      photoPath: stock("cocktail.jpg"),
      logoSvgPath: logo("ferrari-gold.svg"),
      kicker: "VELADA PRIVADA DE FIN DE AÑO",
      headline: "NOCHE DE\nCOCTELERÍA",
      subtitle: "Destilados de reserva, jazz en vivo y cena de cinco tiempos",
      priceUsd: 95,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p08-nobu-omakase-story-9x16",
    scene: buildPhotoJapaneseMaStory({
      brand: makeBrand("nobu", "Nobu Omakase", "gastronomia", "#c42820", "@noburestaurants", "+58 412-555-8000", "Pampatar"),
      photoPath: stock("sushi.jpg"),
      verticalTitle: "OMAKASE",
      headline: "Diez tiempos\nde pesca local.",
      body: "Barra íntima de 8 puestos.\nPargo, atún aleta amarilla y\nsake junmai daiginjo.",
      hankoText: "匠",
      priceUsd: 65,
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
    pngScale: 1.35,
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
