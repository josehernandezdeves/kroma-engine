/**
 * Suite Multi-Formato con Fotos + Logos (KRC v0.6 — Styles P9 → P14)
 * Formatos: 16:9 Billboard (1920×1080), A5 Magazine Cover (1050×1485),
 *           Square 1:1 (1080×1080) y IG Story 9:16 (1080×1920).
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
  buildPhotoBillboard16x9,
  buildPhotoDiagonalCutStory,
  buildPhotoDuotoneBlueNoteSquare,
  buildPhotoMagazineCoverA5,
  buildPhotoPolaroidCollageSquare,
  buildPhotoSwissCircleSquare,
} from "./layout/photoArchetypesV6.ts";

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
    name: "p09-porsche-billboard-16x9",
    scene: buildPhotoBillboard16x9({
      brand: makeBrand("porsche", "Porsche Experience", "eventos", "#d4af37", "@porscheclub.ve", "+58 412-555-9001", "Caracas / Margarita"),
      photoPath: stock("porsche.jpg"),
      logoSvgPath: logo("porsche-white.svg"),
      kicker: "TRACK DAY · EDICIÓN 2026",
      headline: "Precisión\nsin concesiones.",
      subheadline: "Jornada privada de manejo deportivo, telemetría en pista y lounge de hospitalidad.",
      priceUsd: 280,
      priceLabel: "PASE CONDUCTOR · CUPOS LIMITADOS",
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p10-zara-vogue-cover-a5",
    scene: buildPhotoMagazineCoverA5({
      brand: makeBrand("zara-mag", "Zara Studio", "retail", "#f0d49a", "@zara", "+58 414-555-9002", "Costa Azul"),
      photoPath: stock("fashion.jpg"),
      logoSvgPath: logo("zara-ink.svg"),
      issueLine: "EDICIÓN ESPECIAL · DICIEMBRE 2026 · N° 14",
      leftTeaser: "SILUETAS\nDE VERANO\nEN LINO",
      rightTeaser: "El nuevo\nminimalismo\ncaribeño",
      mainFeature: "Resort 2026",
      priceUsd: 59,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p11-spotify-duotone-1x1",
    scene: buildPhotoDuotoneBlueNoteSquare({
      brand: makeBrand("spotify-live", "Spotify Sessions", "eventos", "#ff5b36", "@spotifylive", "+58 412-555-9003", "Pampatar"),
      photoPath: stock("concert.jpg"),
      logoSvgPath: logo("spotify-white.svg"),
      catalogNum: "BLP · 4026\nLIVE IN MARGARITA",
      headline: "MIDNIGHT\nJAZZ CLUB",
      artistLine: "Cuarteto en vivo · Vinilos · Barra de autor",
      priceUsd: 18,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p12-starbucks-polaroid-1x1",
    scene: buildPhotoPolaroidCollageSquare({
      brand: makeBrand("sbx-lookbook", "Starbucks Reserve", "gastronomia", "#173326", "@starbucksreserve", "+58 412-555-9004", "Pampatar"),
      photoLeftPath: stock("coffee.jpg"),
      photoRightPath: stock("espresso2.jpg"),
      logoSvgPath: logo("starbucks-ink.svg"),
      headline: "Mañanas de Origen",
      caption: "Dos espressos de cosecha local + panadería artesanal recién horneada.",
      priceUsd: 12,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p13-puma-diagonal-story-9x16",
    scene: buildPhotoDiagonalCutStory({
      brand: makeBrand("puma", "Puma Running", "fitness", "#d92128", "@pumarunning", "+58 424-555-9005", "Porlamar"),
      photoPath: stock("runner.jpg"),
      logoSvgPath: logo("puma-white.svg"),
      kicker: "NITRO VELOCITY · 2026",
      headline: "CORRE MÁS\nRÁPIDO.",
      subheadline: "Espuma NITRO ultraligera con placa de carbono para romper tu marca en 10K.",
      priceUsd: 145,
      bcvRate,
      bcvDate,
    }),
  },
  {
    name: "p14-swiss-circle-wine-1x1",
    scene: buildPhotoSwissCircleSquare({
      brand: makeBrand("cava-swiss", "Cava del Sur", "bodegon", "#c22b16", "@cavadelsur.ve", "+58 414-555-9006", "Porlamar"),
      photoPath: stock("wine.jpg"),
      kicker: "CATA DE RESERVA · 2026",
      headline: "Vinos\nde Altura",
      subheadline: "Degustación guiada de 4 etiquetas mendocinas y tabla de quesos madurados.",
      priceUsd: 25,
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
