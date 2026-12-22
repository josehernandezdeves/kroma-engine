/**
 * Test Suite v0.8 — Brand DNA Automático (`extract_brand_dna`) + WhatsApp Logo Rescue
 * Prueba el pipeline real sobre 4 logos diversos (PNG multicolor, SVG, emblema dorado
 * y un JPG ruidoso simulado de WhatsApp con fondo blanco sólido).
 * Genera los 4 brand.json + 4 Manuales de Marca Pentagram + 1 flyer comercial 100% auto-coloreado!
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import {
  autoRepairScene,
  buildEditorialPaperMenu,
  exportSceneAssets,
} from "./index.ts";
import { buildBrandIdentitySheet } from "./layout/brandSheetArchetype.ts";

const outDir = join(process.cwd(), "out/v08-brand-dna");
const rescuedDir = join(outDir, "rescued-logos");
mkdirSync(rescuedDir, { recursive: true });

// 0. Sintetizar un logo JPG "malo de WhatsApp" (calidad q65, fondo blanco sólido #f8f7f5)
const whatsappJpgPath = join(outDir, "whatsapp-logo-fuego-y-sal.jpg");
execFileSync(
  "python3",
  [
    "-c",
    `
from PIL import Image, ImageDraw
im = Image.new("RGB", (480, 480), (247, 245, 240))
d = ImageDraw.Draw(im)
# Emblema de restaurante terracota + oliva + dorado con fondo blanco sólido
d.ellipse([60, 60, 420, 420], fill=(184, 67, 36))
d.ellipse([96, 96, 384, 384], outline=(238, 184, 58), width=12)
d.polygon([(240, 128), (326, 290), (154, 290)], fill=(247, 245, 240))
d.ellipse([198, 224, 282, 308], fill=(78, 98, 66))
im.save("${whatsappJpgPath}", "JPEG", quality=65)
`,
  ],
  { stdio: "pipe" }
);

const cases = [
  {
    brandId: "kroma-official",
    name: "Kroma",
    industry: "tecnologia" as const,
    logoPath: join(process.cwd(), "Material-Grafico/Isotipos/02-isotipo-color-transparente.png"),
    contact: { instagram: "@kroma.lat", whatsapp: "+58 412-555-0001", city: "Isla de Margarita" },
  },
  {
    brandId: "fuego-y-sal-wa",
    name: "Fuego & Sal",
    industry: "gastronomia" as const,
    logoPath: whatsappJpgPath,
    contact: { instagram: "@fuegoysal.ve", whatsapp: "+58 414-790-2211", city: "Pampatar" },
  },
  {
    brandId: "starbucks-auto",
    name: "Starbucks Reserve",
    industry: "gastronomia" as const,
    logoPath: join(process.cwd(), "assets/logos/starbucks-ink.svg"),
    contact: { instagram: "@starbucksreserve", whatsapp: "+58 412-555-2000", city: "Pampatar" },
  },
  {
    brandId: "ferrari-auto",
    name: "Ferrari Club",
    industry: "eventos" as const,
    logoPath: join(process.cwd(), "assets/logos/ferrari-gold.svg"),
    contact: { instagram: "@ferrariclub.ve", whatsapp: "+58 412-555-7000", city: "Caracas" },
  },
];

for (const c of cases) {
  const result = extractBrandDNA({
    ...c,
    assetsOutDir: join(rescuedDir, c.brandId),
  });

  writeFileSync(
    join(outDir, `${c.brandId}-brand.json`),
    JSON.stringify(result.brand, null, 2),
    "utf-8"
  );

  // Generar Manual de Marca Pentagram de 1 página
  const rawSheet = buildBrandIdentitySheet(result.brand);
  const { scene: sheet, report, repairs } = autoRepairScene(rawSheet, 2);
  exportSceneAssets({
    scene: sheet,
    outDir,
    fileBaseName: `${c.brandId}-brand-sheet`,
    pngScale: 1.0,
  });

  console.log(
    `[${c.brandId}] solidBgRescued=${result.hadSolidBackgroundRescued} primary=${result.brand.palette.primary} secondary=${result.brand.palette.secondary} accent=${result.brand.palette.accent} | sheetQA=${report.score}/100 passed=${report.passed} collisions=${report.metrics.collisionCount} safe=${report.metrics.safeZoneViolations} repairs=${repairs.length}`
  );
  if (report.defects.length > 0) {
    console.log("  defects:", report.defects.map((d) => `${d.code}:${d.nodeIds.join("+")}`).join(", "));
  }

  // Para el logo rescatado de WhatsApp ("Fuego & Sal"), generar también un Menú BCV 100% auto-coloreado!
  if (c.brandId === "fuego-y-sal-wa") {
    const rawMenu = buildEditorialPaperMenu({
      brand: result.brand,
      sectionTitle: "Carta del Horno",
      subtitle: "Colores extraídos 100% automáticamente desde el JPG de WhatsApp",
      items: [
        { name: "Empanadas de Cazón", description: "Masa crocante de maíz y guiso margariteño", priceUsd: 7 },
        { name: "Pargo a la Sal Marina", description: "Horneado entero con hierbas y limón criollo", priceUsd: 21 },
        { name: "Tostones de Cangrejo", description: "Con salsa tártara de alcaparras y ají dulce", priceUsd: 13 },
        { name: "Quesillo de Coco", description: "Caramelo oscuro de papelón artesanal", priceUsd: 6 },
      ],
      bcvRate: 54.85,
      bcvDate: "22/12/2026",
    });
    const repairedMenu = autoRepairScene(rawMenu, 2);
    exportSceneAssets({
      scene: repairedMenu.scene,
      outDir,
      fileBaseName: "fuego-y-sal-auto-menu",
      pngScale: 1.3,
    });
    console.log(
      `[fuego-y-sal-auto-menu] score=${repairedMenu.report.score}/100 passed=${repairedMenu.report.passed} collisions=${repairedMenu.report.metrics.collisionCount} safe=${repairedMenu.report.metrics.safeZoneViolations}`
    );
  }
}
