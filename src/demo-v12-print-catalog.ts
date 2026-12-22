/**
 * Kroma Prisma Engine (v1.2) — Demo End-to-End:
 * 1. Prep-Print Pro: Bleed 3mm + Crop Marks + Registro + Barra CMYK + Preflight DPI + PDF DeviceCMYK real (Ghostscript)
 * 2. SVG por Capas Nombradas para Adobe Illustrator / Affinity / Figma
 * 3. Catálogo Editorial Multipágina (6 páginas) compilado en un único PDF vectorial vía pdfunite
 */

import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { buildMultiPageCatalog, exportMultiPageCatalogPdf } from "./layout/catalogEngine.ts";
import { buildMultiCategoryMenu } from "./layout/multiCategoryMenu.ts";
import { buildSmartAdaptedPhotoPoster } from "./layout/photoSmartArchetype.ts";
import { exportPrintReadyPackage } from "./print/prepPrintEngine.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v12-print-catalog");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.2 — Imprenta Pro CMYK + SVG Capas + Catálogo 6p PDF ===\n");

// 1. Extraer Brand DNA de Fuego & Sal
const logoJpg = path.resolve("out/v08-brand-dna/whatsapp-logo-fuego-y-sal.jpg");
const { brand } = extractBrandDNA({
  brandId: "fuego-y-sal",
  name: "Fuego & Sal",
  tagline: "Cocina Nikkei, Brasa Marina & Coctelería de Autor",
  industry: "gastronomia",
  logoPath: logoJpg,
  contact: {
    instagram: "@fuegoysal.mgta",
    whatsapp: "+58 412-555-8821",
    city: "Pampatar, Margarita",
  },
  assetsOutDir: path.join(OUT_DIR, "brand-work"),
});

// 2. Prep-Print Pro sobre Flyer Fotográfico A5 (Bleed 3mm + Crop Marks + CMYK + SVG por capas)
console.log("--- 1. Prep-Print Pro (Flyer A5 Fotográfico + Bleed 3mm + CMYK + SVG Capas) ---");
const flyerRaw = buildSmartAdaptedPhotoPoster({
  brand,
  rawPhotoPath: path.resolve("assets/stock/sushi.jpg"),
  format: "flyer_a5",
  kicker: "EDICIÓN IMPRESA A5",
  headline: "Noche de sushi & coctelería",
  subheadline: "Viernes y sábados de 6pm a 11pm · Pampatar",
  priceUsd: 16,
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  workDir: path.join(OUT_DIR, "flyer-work"),
}).scene;
const flyerRep = autoRepairScene(flyerRaw, 2);

const printFlyer = exportPrintReadyPackage({
  scene: flyerRep.scene,
  outDir: OUT_DIR,
  fileBaseName: "01-flyer-a5-fuego-y-sal",
  bleedMm: 3,
});

const layeredSvgContent = fs.readFileSync(printFlyer.layeredSvgPath, "utf-8");
const layerIds = [...layeredSvgContent.matchAll(/<g id="(\d+_[^"]+)"/g)].map((m) => m[1]);
console.log(`  QA Arte base: ${flyerRep.report.score}/100 (col=${flyerRep.report.metrics.collisionCount}, safe=${flyerRep.report.metrics.safeZoneViolations})`);
console.log(`  Capas SVG Illustrator/Figma (${layerIds.length}): ${layerIds.join(", ")}`);
console.log(`  Preflight DPI mínimo: ${printFlyer.preflight.minEffectiveDpi} DPI | Trim: ${printFlyer.preflight.trimMm.widthMm}×${printFlyer.preflight.trimMm.heightMm}mm | Bleed: ${printFlyer.preflight.bleedMm}mm`);
console.log(`  PDF DeviceCMYK real (Ghostscript): ${printFlyer.cmykVerified ? "✅ VERIFICADO" : "❌ NO DISPONIBLE"} -> ${path.basename(printFlyer.cmykPdfPath ?? "")}`);

// 3. Prep-Print Pro sobre Menú Multi-Categoría A5 (Carta Impresa de Mesa)
console.log("\n--- 2. Prep-Print Pro (Menú A5 2 Columnas + CMYK + SVG Capas) ---");
const menuRaw = buildMultiCategoryMenu({
  brand,
  format: "flyer_a5",
  menuTitle: "Carta Nocturna",
  subtitle: "Cocina Nikkei, brasa marina y coctelería de autor",
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  categories: [
    {
      title: "Entradas & Crudos",
      items: [
        { name: "Tiradito de Pargo", description: "Ají margariteño, lima y cilantro fresco", priceUsd: 15 },
        { name: "Tataki de Atún Rojo", description: "Costra de sésamo negro y ponzu cítrico", priceUsd: 14.5 },
        { name: "Gyozas de Cerdo", description: "6 piezas a la plancha con aceite de chile", priceUsd: 11 },
      ],
    },
    {
      title: "Rolls Especiales",
      items: [
        { name: "Pampatar Acevichado", description: "Pesca del día, aguacate y leche de tigre", priceUsd: 16 },
        { name: "Fuego & Sal Roll", description: "Salmón flameado, queso crema y miel picante", priceUsd: 17 },
        { name: "Ebi Crunch", description: "Langostino tempura, palta y salsa tare", priceUsd: 15.5 },
      ],
    },
    {
      title: "Coctelería de Autor",
      items: [
        { name: "Yuzu Spritz", description: "Sake seco, yuzu japonés y espumante", priceUsd: 12 },
        { name: "Negroni Ahumado", description: "Gin botánico, vermut rojo y madera de cedro", priceUsd: 13 },
      ],
    },
    {
      title: "Postres",
      items: [
        { name: "Cheesecake de Matcha", description: "Base de galleta tostada y cremoso japonés", priceUsd: 8.5 },
        { name: "Volcán de Cacao 70%", description: "Cacao venezolano tibio con helado de vainilla", priceUsd: 9 },
      ],
    },
  ],
});
const menuRep = autoRepairScene(menuRaw, 2);
const printMenu = exportPrintReadyPackage({
  scene: menuRep.scene,
  outDir: OUT_DIR,
  fileBaseName: "02-menu-a5-carta-nocturna",
  bleedMm: 3,
});
console.log(`  QA Menú base: ${menuRep.report.score}/100 | PDF DeviceCMYK: ${printMenu.cmykVerified ? "✅ VERIFICADO" : "❌"} -> ${path.basename(printMenu.cmykPdfPath ?? "")}`);

// 4. Catálogo Editorial Multipágina (6 páginas en 1 solo PDF vectorial)
console.log("\n--- 3. Catálogo Editorial Multipágina (6 páginas -> 1 PDF vectorial) ---");
const catalogPages = buildMultiPageCatalog({
  brand,
  catalogTitle: "Colección Temporada 2026",
  editionLabel: "CATÁLOGO OFICIAL · DIC 2026",
  manifesto:
    "Nuestra propuesta celebra el producto fresco de la Isla de Margarita con técnica japonesa contemporánea, coctelería botánica y café de especialidad. Todos los precios se muestran en divisas y bolívares a tasa oficial BCV.",
  coverPhotoPath: path.resolve("assets/stock/cocktail.jpg"),
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  workDir: path.join(OUT_DIR, "catalog-work"),
  products: [
    // Página 3 (Cocina & Barra)
    {
      sku: "FS-001",
      category: "Cocina & Barra",
      name: "Roll Pampatar Acevichado",
      description: "Pesca blanca del día, aguacate cremoso y leche de tigre cítrica.",
      priceUsd: 16,
      photoPath: path.resolve("assets/stock/sushi.jpg"),
    },
    {
      sku: "FS-002",
      category: "Cocina & Barra",
      name: "Yuzu Spritz Ahumado",
      description: "Sake seco artesanal, yuzu japonés, espumante y romero flameado.",
      priceUsd: 12,
      photoPath: path.resolve("assets/stock/cocktail.jpg"),
    },
    {
      sku: "FS-003",
      category: "Cocina & Barra",
      name: "Copa Reserva del Valle",
      description: "Selección de cava servida a temperatura óptima para maridaje Nikkei.",
      priceUsd: 14,
      photoPath: path.resolve("assets/stock/wine.jpg"),
    },
    {
      sku: "FS-004",
      category: "Cocina & Barra",
      name: "Espresso Tónico Botánico",
      description: "Doble extracción de origen andino con tónica seca y piel de naranja.",
      priceUsd: 6.5,
      photoPath: path.resolve("assets/stock/espresso2.jpg"),
    },
    // Página 4 (Café & Experiencias)
    {
      sku: "FS-005",
      category: "Café & Sobremesa",
      name: "Latte de Especias",
      description: "Leche emulsionada, espresso recién molido y toque de cardamomo.",
      priceUsd: 5.5,
      photoPath: path.resolve("assets/stock/coffee.jpg"),
    },
    {
      sku: "FS-006",
      category: "Café & Sobremesa",
      name: "Ritual Cuidado Botánico",
      description: "Amenidad exclusiva de nuestra terraza con aceites cítricos naturales.",
      priceUsd: 18,
      photoPath: path.resolve("assets/stock/skincare.jpg"),
    },
    {
      sku: "FS-007",
      category: "Café & Sobremesa",
      name: "Lámpara de Mesa Studio",
      description: "Pieza de diseño cálido edición limitada de nuestra galería local.",
      priceUsd: 45,
      photoPath: path.resolve("assets/stock/lamp.jpg"),
    },
    {
      sku: "FS-008",
      category: "Café & Sobremesa",
      name: "Edición Vinilo Lounge",
      description: "Compilación física de sesiones sunset grabadas en Pampatar.",
      priceUsd: 28,
      photoPath: path.resolve("assets/stock/vinyl.jpg"),
    },
  ],
});

const catalogExport = exportMultiPageCatalogPdf({
  pages: catalogPages,
  outDir: OUT_DIR,
  fileBaseName: "03-catalogo-fuego-y-sal-5p",
});

let all100 = flyerRep.report.score === 100 && menuRep.report.score === 100;
for (const p of catalogExport.pages) {
  const r = p.qaReport;
  if (r.score !== 100 || r.metrics.collisionCount > 0 || r.metrics.safeZoneViolations > 0) {
    all100 = false;
  }
  console.log(
    `  ${r.score === 100 ? "✅" : "⚠"} Página ${p.pageNumber} [${p.kind}] QA=${r.score}/100 (col=${r.metrics.collisionCount}, safe=${r.metrics.safeZoneViolations})`
  );
  for (const d of r.defects) {
    console.log(`      ⚠ [${d.severity}] ${d.code}: ${d.message}`);
  }
}

console.log(
  `\n  📄 PDF Multipágina generado: ${path.basename(catalogExport.mergedPdfPath)} (${catalogExport.pageCountVerified} páginas verificadas por pdfinfo)`
);
console.log(`  🖼 Hoja de contacto generada: ${path.basename(catalogExport.contactSheetPngPath)}`);
console.log(all100 ? "\n🎉 TODOS LOS OUTPUTS v1.2 EN 100/100 QA." : "\n⚠ HAY ASPECTOS POR REFINAR.");
