/**
 * Kroma Prisma Engine (v1.8) — Demo End-to-End:
 * Gramática Modular + Códigos QR Vectoriales Escaneables con Monograma + Packs por Rubro:
 *  1. Inmobiliaria (Ficha de Propiedad + Specs m²/Hab/Baños/Puestos + QR WhatsApp)
 *  2. Clínica / Salud (Estética clínica limpia + Checklist + Precio BCV + QR Cita)
 *  3. Moda / Retail Lookbook (Editorial Split + Tallas + Precio Dual BCV + QR Catálogo)
 */

import fs from "node:fs";
import path from "node:path";
import { exportSceneAssets } from "./compiler/exporter.ts";
import type { BrandDNA } from "./contracts/brand.ts";
import {
  buildFashionLookbookPoster,
  buildHealthcarePromoPoster,
  buildRealEstatePropertyCard,
} from "./layout/industryPacks.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v18-industry-qr");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.8 — Gramática Modular + QR Vectoriales + Packs por Rubro ===\n");

const realEstateBrand: BrandDNA = {
  brandId: "costa-azul-inmobiliaria",
  version: "1.0",
  name: "Costa Azul Realty",
  tagline: "Propiedades Exclusivas en Margarita",
  industry: "servicios",
  tone: "premium",
  palette: {
    primary: "#1c3d5a",
    secondary: "#c89b54",
    accent: "#1c3d5a",
    neutralLight: "#f8f7f4",
    neutralDark: "#14171a",
    ramps: {},
  },
  typography: { displayFamily: "Noto Serif Display", bodyFamily: "Noto Sans", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@costaazul.realty", whatsapp: "+58 412-555-7740", city: "Pampatar, Margarita" },
};

const clinicBrand: BrandDNA = {
  brandId: "clinica-lumina",
  version: "1.0",
  name: "Clínica Lumina",
  tagline: "Odontología Estética & Bienestar",
  industry: "salud",
  tone: "minimalista",
  palette: {
    primary: "#0f6b70",
    secondary: "#5bb5b0",
    accent: "#0f6b70",
    neutralLight: "#f4f8f8",
    neutralDark: "#102226",
    ramps: {},
  },
  typography: { displayFamily: "Noto Serif Display", bodyFamily: "Noto Sans", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@clinicalumina.ve", whatsapp: "+58 414-555-2219", city: "Porlamar, Margarita" },
};

const fashionBrand: BrandDNA = {
  brandId: "casa-brisa",
  version: "1.0",
  name: "Casa Brisa",
  tagline: "Lino Caribeño & Sastrería Relajada",
  industry: "moda",
  tone: "editorial",
  palette: {
    primary: "#8a422b",
    secondary: "#d8b482",
    accent: "#8a422b",
    neutralLight: "#faf7f2",
    neutralDark: "#151412",
    ramps: {},
  },
  typography: { displayFamily: "Noto Serif Display", bodyFamily: "Noto Sans", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@casabrisa.studio", whatsapp: "+58 412-555-9031", city: "La Asunción, Margarita" },
};

// 1. Inmobiliaria
const reRaw = buildRealEstatePropertyCard({
  brand: realEstateBrand,
  operationTag: "EN VENTA",
  propertyTitle: "Villa Contemporánea Vista al Mar",
  locationLine: "Urb. Playa El Ángel · Pampatar, Isla de Margarita",
  specs: { areaM2: "280 m²", beds: "4", baths: "4.5", parking: "3" },
  priceUsd: 245000,
  qrWhatsappUrl: "https://wa.me/584125557740?text=Hola%20quiero%20agendar%20visita%20Villa%20El%20Angel",
  rawPhotoPath: path.resolve("assets/stock/architecture.jpg"),
  workDir: path.join(OUT_DIR, "re-work"),
});
const reRep = autoRepairScene(reRaw, 2);
exportSceneAssets({ scene: reRep.scene, outDir: OUT_DIR, fileBaseName: "01-inmobiliaria-villa-qr" });
console.log(
  `  ${reRep.report.score === 100 ? "✅" : "⚠"} 01-inmobiliaria-villa-qr | QA=${reRep.report.score}/100 (col=${reRep.report.metrics.collisionCount}, safe=${reRep.report.metrics.safeZoneViolations})`
);

// 2. Clínica / Salud
const hcRaw = buildHealthcarePromoPoster({
  brand: clinicBrand,
  specialtyTag: "ODONTOLOGÍA ESTÉTICA",
  headline: "Evaluación & Limpieza Ultrasónica",
  subheadline: "Tecnología indolora, diagnóstico digital 3D y plan personalizado.",
  benefits: [
    "Limpieza ultrasónica profunda + pulido",
    "Evaluación clínica y radiografía digital",
    "Aplicación de flúor remineralizante",
    "Descuento del 15% en blanqueamiento LED",
  ],
  priceUsd: 35,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  qrBookingUrl: "https://wa.me/584145552219?text=Hola%20quiero%20agendar%20evaluacion%20dental",
});
const hcRep = autoRepairScene(hcRaw, 2);
exportSceneAssets({ scene: hcRep.scene, outDir: OUT_DIR, fileBaseName: "02-clinica-salud-qr" });
console.log(
  `  ${hcRep.report.score === 100 ? "✅" : "⚠"} 02-clinica-salud-qr | QA=${hcRep.report.score}/100 (col=${hcRep.report.metrics.collisionCount}, safe=${hcRep.report.metrics.safeZoneViolations})`
);

// 3. Moda / Retail Lookbook
const faRaw = buildFashionLookbookPoster({
  brand: fashionBrand,
  seasonTag: "RESORT 2026",
  garmentName: "Conjunto Lino Arena",
  fabricNote: "100% lino europeo lavado a la piedra. Caída fluida y corte atemporal hecho en la isla.",
  sizes: ["XS", "S", "M", "L", "XL"],
  priceUsd: 58,
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  qrCatalogUrl: "https://wa.me/584125559031?text=Hola%20quiero%20el%20Conjunto%20Lino%20Arena",
  rawPhotoPath: path.resolve("assets/stock/fashion.jpg"),
  workDir: path.join(OUT_DIR, "fa-work"),
});
const faRep = autoRepairScene(faRaw, 2);
exportSceneAssets({ scene: faRep.scene, outDir: OUT_DIR, fileBaseName: "03-moda-lookbook-qr" });
console.log(
  `  ${faRep.report.score === 100 ? "✅" : "⚠"} 03-moda-lookbook-qr | QA=${faRep.report.score}/100 (col=${faRep.report.metrics.collisionCount}, safe=${faRep.report.metrics.safeZoneViolations})`
);
