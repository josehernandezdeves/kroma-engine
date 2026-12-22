/**
 * Galería v0.4 — 10 Nuevos Estilos de Diseño Gráfico (Estilos 09 → 18)
 * Total acumulado en Kroma Render Core: 18 lenguajes visuales distintos.
 */

import { join } from "node:path";
import {
  autoRepairScene,
  buildBotanicalApothecaryPoster,
  buildBrutalistConcretePoster,
  buildCityPop80sPoster,
  buildKineticSportPoster,
  buildMediterraneanAzulejoPoster,
  buildMidCenturyModernPoster,
  buildNewspaperBroadsheetPoster,
  buildPopOpArt60sPoster,
  buildScandinavianCatalogPoster,
  buildTropicalModernismPoster,
  exportSceneAssets,
  generateToneRamp,
  pickTypographyForIndustry,
  type BrandDNA,
} from "./index.ts";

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

const runs = [
  {
    name: "09-midcentury-palma-hotel",
    scene: buildMidCenturyModernPoster({
      brand: quickBrand("palma-hotel", "Palma Boutique", "hoteleria", "#4b5e3c", "@palmaboutique.ve", "+58 412-501-2200", "Playa El Yaque"),
      kicker: "ESCAPADA DE FIN DE SEMANA",
      headline: "SOL, BRISA\n& PISCINA",
      subheadline: "Day Pass frente al mar con almuerzo tropical, toldos y 2 cócteles incluidos.",
      details: "Viernes a Domingo · 9:00 am – 6:00 pm\nReserva previa con 24h",
      priceUsd: 45,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "10-brutalist-kinetix-box",
    scene: buildBrutalistConcretePoster({
      brand: quickBrand("kinetix-box", "Kinetix Box", "fitness", "#0e0e0e", "@kinetixbox.mgta", "+58 414-309-1180", "Porlamar"),
      indexCode: "PLAN · 2026 / FULL",
      stackedLines: ["ENTRENA", "SIN EXCUSAS", "TODOS LOS DÍAS"],
      manifesto: "Acceso ilimitado a clases de CrossFit, halterofilia, movilidad y Open Box. Coaches certificados y programación progresiva.",
      priceUsd: 55,
      priceUnit: "MENSUALIDAD FULL",
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "11-apothecary-herbario-isla",
    scene: buildBotanicalApothecaryPoster({
      brand: quickBrand("herbario-isla", "Herbario Isla", "estetica", "#1a261f", "@herbarioisla", "+58 424-608-4411", "La Asunción"),
      formulaNumber: "N° 014 · 50 ML · LOTE ARTESANAL",
      productName: "Sérum Botánico\nde Moringa",
      botanicalLatin: "Moringa oleifera & Rosa mosqueta",
      notes: "Aceite facial ligero de rápida absorción. Ilumina, repara la barrera cutánea y calma la piel tras la exposición solar.",
      ingredients: "Prensado en frío · Vitamina E natural\nLibre de parabenos y fragancias sintéticas",
      priceUsd: 26,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "12-kinetic-margarita-10k",
    scene: buildKineticSportPoster({
      brand: quickBrand("mgta-run", "Margarita Run Club", "fitness", "#1b55f5", "@margaritarunclub", "+58 412-774-9002", "Pampatar"),
      eventTag: "EDICIÓN COSTERA · 2026",
      bigNumber: "10K",
      headline: "CARRERA DEL\nAMANECER",
      dateVenue: "Domingo 28 Dic · 6:00 AM\nSalida: Castillo San Carlos\nKit + franela + hidratación",
      priceUsd: 20,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "13-azulejo-osteria-mare",
    scene: buildMediterraneanAzulejoPoster({
      brand: quickBrand("osteria-mare", "Osteria del Mare", "gastronomia", "#164396", "@osteriadelmare.ve", "+58 414-990-3100", "Bahía de Pampatar"),
      headline: "Pranzo di Domenica",
      subtitle: "Pasta hecha a mano y frutos frescos del Caribe",
      items: [
        { name: "Linguine alle Vongole", description: "Almejas frescas, vino blanco, ajo y perejil", priceUsd: 17 },
        { name: "Risotto al Limone", description: "Arroz Carnaroli, limón criollo y camarones", priceUsd: 19 },
        { name: "Fritto Misto di Mare", description: "Calamares, pesca del día y alioli de albahaca", priceUsd: 16 },
        { name: "Tiramisú della Casa", description: "Mascarpone artesanal y espresso recién colado", priceUsd: 8 },
      ],
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "14-broadsheet-cronica-pan",
    scene: buildNewspaperBroadsheetPoster({
      brand: quickBrand("cronica-pan", "La Crónica del Pan", "gastronomia", "#8a1c28", "@lacronicadelpan", "+58 412-401-6620", "Porlamar"),
      editionMeta: "VOL. IV · N° 21 · HORNEADO AL ALBA",
      headline: "Masa madre de 36 horas llega a Porlamar",
      deck: "Fermentación lenta en frío, harinas seleccionadas y corteza crujiente recién salida del horno de piedra.",
      colLeft: "Cada mañana a las 7:00 am salen del horno nuestras hogazas de campo, baguettes rústicas y focaccias de romero con aceite de oliva extra virgen.",
      colRight: "Sin aditivos ni levaduras comerciales. Acompaña tu pan con mantequilla batida de sal marina, mermelada de guayaba o café filtrado.",
      couponTitle: "Hogaza Campesina + 2 Croissants de Mantequilla",
      priceUsd: 10,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "15-citypop-onda-stereo",
    scene: buildCityPop80sPoster({
      brand: quickBrand("onda-stereo", "Onda Stereo", "retail", "#19244a", "@ondastereo.ve", "+58 424-512-0088", "Costa Azul"),
      catalogTag: "HI-FI · VINILOS & CAFÉ · 1984",
      headline: "NOCHE DE\nCITY POP",
      subheadline: "Escucha en tornamesas Technics, venta de vinilos japoneses y cold brew tónico.",
      specs: "VIERNES 26 DIC · 6:00 PM – 11:00 PM\nENTRADA CON BEBIDA INCLUIDA",
      priceUsd: 15,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "16-popart-caribe-fest",
    scene: buildPopOpArt60sPoster({
      brand: quickBrand("caribe-pop", "Caribe Pop", "eventos", "#f26a21", "@caribepop.fest", "+58 412-889-5501", "Pampatar"),
      kicker: "MERCADO CREATIVO & MÚSICA",
      headline: "Bazar de\nDiseño Local",
      subheadline: "40 marcas independientes, ilustración, serigrafía en vivo, vinilos y food trucks frente al mar.",
      priceUsd: 5,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "17-scandi-norte-hogar",
    scene: buildScandinavianCatalogPoster({
      brand: quickBrand("norte-hogar", "Norte Hogar", "retail", "#9e6443", "@nortehogar.ve", "+58 414-215-7700", "Porlamar"),
      collectionTag: "CATÁLOGO · OBJETO N° 08",
      objectName: "Lámpara Söl",
      description: "Cúpula en aluminio mate terracota con base de acero pavonado y luz cálida regulable.",
      specs: [
        ["Dimensiones", "Ø 32 cm × H 48 cm"],
        ["Material", "Aluminio mate & acero negro"],
        ["Disponibilidad", "Entrega inmediata en Margarita"],
      ],
      priceUsd: 89,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "18-tropical-modernism-caribe",
    scene: buildTropicalModernismPoster({
      brand: quickBrand("galeria-caribe", "Galería Caribe", "eventos", "#0d6e4c", "@galeriacaribe.ve", "+58 412-903-1950", "Isla de Margarita"),
      museumTag: "EXPOSICIÓN · ARTE CINÉTICO",
      headline: "Color, Luz\ny Movimiento",
      subheadline: "Muestra colectiva de arte geométrico y cinetismo contemporáneo del Caribe venezolano.",
      dates: "Del 22 Dic al 15 Ene · Mar a Dom\n10:00 am – 7:00 pm · Visita guiada",
      priceUsd: 10,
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
