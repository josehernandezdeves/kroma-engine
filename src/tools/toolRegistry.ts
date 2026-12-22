/**
 * Kroma Render Core (KRC) — Typed Tool Registry for AI Orchestrator
 * La IA nunca escribe coordenadas ni hexadecimales a mano: solo orquesta
 * estas herramientas deterministas y verificables.
 */

import {
  deriveColorHarmony,
  generateToneRamp,
  selectLogoVariant,
} from "../color/colorEngine.ts";
import { exportSceneAssets } from "../compiler/exporter.ts";
import { compileSceneToSvg } from "../compiler/svgCompiler.ts";
import type { BrandDNA, IndustryTag } from "../contracts/brand.ts";
import type { CanvasFormatId, MenuItemData, SceneGraph } from "../contracts/scene.ts";
import { buildMenuBcvScene } from "../layout/layoutSolver.ts";
import { buildCampaignPack } from "../layout/campaignPack.ts";
import { buildSeamlessCarousel } from "../layout/carouselEngine.ts";
import { buildMultiCategoryMenu } from "../layout/multiCategoryMenu.ts";
import { buildMultiPageCatalog, exportMultiPageCatalogPdf } from "../layout/catalogEngine.ts";
import {
  buildCurvedSealArtisanalPoster,
  buildKnockoutEditorialPoster,
} from "../layout/expressiveArchetypes.ts";
import { exportMotionReel } from "../motion/motionReelEngine.ts";
import { extractProductCutout } from "../image/cutoutEngine.ts";
import {
  buildProductPopOutCardPoster,
  buildTextBehindSubjectPoster,
} from "../layout/cutoutArchetypes.ts";
import { exportPrintReadyPackage, runPrintPreflight } from "../print/prepPrintEngine.ts";
import { compileSceneToLayeredSvg } from "../compiler/svgCompiler.ts";
import { buildBcvStamp, formatMenuItemsBcv } from "../pricing/bcvPricing.ts";
import { patchSceneText, updateSceneBcvRate } from "../pricing/bcvReRender.ts";
import { parseSpanishBrief } from "../orchestrator/intentParser.ts";
import { orchestrateDesign } from "../orchestrator/designOrchestrator.ts";
import { auditSceneQA, autoRepairScene } from "../qa/visualQaCritic.ts";
import { auditAntiAiCliche, runHybridVisualAudit } from "../qa/hybridVisualCritic.ts";
import { runTwoTierAutoRepair } from "../qa/twoTierRepair.ts";
import { pickTypographyForIndustry } from "../typography/typographyEngine.ts";

export interface KromaToolDescriptor {
  name: string;
  domain: "brand" | "pricing" | "layout" | "color" | "qa" | "render";
  deterministic: boolean;
  description: string;
}

export const KROMA_TOOL_CATALOG: KromaToolDescriptor[] = [
  {
    name: "generate_tone_ramp",
    domain: "color",
    deterministic: true,
    description: "Genera una escala tonal 50..950 en OKLCH con gamut mapping a sRGB.",
  },
  {
    name: "derive_color_harmony",
    domain: "color",
    deterministic: true,
    description: "Deriva fondo, superficie, acentos y textos validados con APCA/WCAG.",
  },
  {
    name: "select_logo_variant",
    domain: "brand",
    deterministic: true,
    description: "Elige automáticamente la variante de logo con mayor contraste.",
  },
  {
    name: "pick_typography_for_industry",
    domain: "brand",
    deterministic: true,
    description: "Asigna escala modular y pairing tipográfico por rubro.",
  },
  {
    name: "format_menu_items_bcv",
    domain: "pricing",
    deterministic: true,
    description: "Calcula precios duales $ y Bs. a tasa BCV con redondeo comercial.",
  },
  {
    name: "build_menu_bcv_scene",
    domain: "layout",
    deterministic: true,
    description: "Construye el grafo scene.json de menú/lista con safe zones y grillas.",
  },
  {
    name: "audit_scene_qa",
    domain: "qa",
    deterministic: true,
    description: "Evalúa invariantes (colisiones, contraste, balance) y puntúa 0–100.",
  },
  {
    name: "auto_repair_scene",
    domain: "qa",
    deterministic: true,
    description: "Ejecuta el bucle cerrado de auto-reparación determinista.",
  },
  {
    name: "compile_scene_to_svg",
    domain: "render",
    deterministic: true,
    description: "Compila scene.json a SVG vectorial puro.",
  },
  {
    name: "export_scene_assets",
    domain: "render",
    deterministic: true,
    description: "Exporta SVG, PDF vectorial y PNG 2x con hash determinista.",
  },
  {
    name: "parse_spanish_brief",
    domain: "layout",
    deterministic: true,
    description: "Extrae intención, formato, headline, precio USD y horarios desde español natural.",
  },
  {
    name: "orchestrate_design",
    domain: "layout",
    deterministic: true,
    description: "Genera múltiples movimientos gráficos, ejecuta QA/Auto-Repair y elige 4 variantes diversas.",
  },
  {
    name: "update_scene_bcv_rate",
    domain: "pricing",
    deterministic: true,
    description: "Recalcula en 1 clic todos los precios en Bs. y sellos BCV de un scene.json en <2ms ($0 IA).",
  },
  {
    name: "patch_scene_text",
    domain: "layout",
    deterministic: true,
    description: "Aplica un parche textual en vivo sobre cualquier nodo de un scene.json con re-fit y QA.",
  },
  {
    name: "build_campaign_pack",
    domain: "layout",
    deterministic: true,
    description: "Genera un pack coherente de hasta 5 formatos (4:5, 9:16, 1:1, 16:9 horizontal, A5) desde 1 brief.",
  },
  {
    name: "build_seamless_carousel",
    domain: "layout",
    deterministic: true,
    description: "Genera carruseles editoriales de 3 a 8 láminas con continuidad visual entre cortes.",
  },
  {
    name: "build_multi_category_menu",
    domain: "layout",
    deterministic: true,
    description: "Construye un menú de 2 columnas balanceadas con múltiples categorías y precios duales BCV.",
  },
  {
    name: "compile_scene_to_layered_svg",
    domain: "render",
    deterministic: true,
    description: "Compila scene.json a SVG profesional por capas nombradas para Adobe Illustrator/Affinity/Figma.",
  },
  {
    name: "export_print_ready_package",
    domain: "render",
    deterministic: true,
    description: "Genera pliego de imprenta con bleed 3mm, crop marks, barra CMYK, preflight DPI y PDF DeviceCMYK.",
  },
  {
    name: "build_multi_page_catalog",
    domain: "layout",
    deterministic: true,
    description: "Genera catálogos editoriales multipágina (portada, índice, grillas 2×2, contraportada) en 1 PDF.",
  },
  {
    name: "run_hybrid_visual_audit",
    domain: "qa",
    deterministic: true,
    description: "Ejecuta auditoría híbrida: matemático + píxeles reales (CV) + guardrail anti-cliché IA.",
  },
  {
    name: "run_two_tier_auto_repair",
    domain: "qa",
    deterministic: true,
    description: "Auto-reparación en 2 niveles: micro-parches deterministas + re-arquitectura automática de layout.",
  },
  {
    name: "build_knockout_editorial_poster",
    domain: "layout",
    deterministic: true,
    description: "Genera afiche editorial con fotografía dentro de letras monumentales (Knockout Text) + sello circular.",
  },
  {
    name: "build_curved_seal_artisanal_poster",
    domain: "layout",
    deterministic: true,
    description: "Genera afiche artesanal con texto arqueado (<textPath>) sobre medallón fotográfico circular.",
  },
  {
    name: "export_motion_reel",
    domain: "render",
    deterministic: true,
    description: "Compila cualquier scene.json en un video MP4 H.264 9:16 animado (Reels / WhatsApp Status).",
  },
  {
    name: "extract_product_cutout",
    domain: "render",
    deterministic: true,
    description: "Recorta sujeto/producto de foto de estudio con alpha matting, anti-halo y sombra física proyectada.",
  },
  {
    name: "build_text_behind_subject_poster",
    domain: "layout",
    deterministic: true,
    description: "Construye composición de profundidad 3D con tipografía monumental detrás del producto recortado.",
  },
  {
    name: "build_product_popout_card_poster",
    domain: "layout",
    deterministic: true,
    description: "Construye tarjeta e-commerce 3D Pop-Out donde el producto recortado rompe el marco geométrico.",
  },
];

export const kromaTools = {
  generateToneRamp,
  deriveColorHarmony,
  selectLogoVariant,
  pickTypographyForIndustry: (industry: IndustryTag) =>
    pickTypographyForIndustry(industry),
  formatMenuItemsBcv,
  buildBcvStamp,
  buildMenuBcvScene: (params: {
    brand: BrandDNA;
    format?: CanvasFormatId;
    polarity?: "dark" | "light";
    title: string;
    subtitle: string;
    badgeText?: string;
    items: MenuItemData[];
    bcvRate: number;
    bcvDate?: string;
    seed?: number;
  }): SceneGraph => buildMenuBcvScene(params),
  auditSceneQA,
  autoRepairScene,
  compileSceneToSvg,
  exportSceneAssets,
  parseSpanishBrief,
  orchestrateDesign,
  updateSceneBcvRate,
  patchSceneText,
  buildCampaignPack,
  buildSeamlessCarousel,
  buildMultiCategoryMenu,
  compileSceneToLayeredSvg,
  runPrintPreflight,
  exportPrintReadyPackage,
  buildMultiPageCatalog,
  exportMultiPageCatalogPdf,
  auditAntiAiCliche,
  runHybridVisualAudit,
  runTwoTierAutoRepair,
  buildKnockoutEditorialPoster,
  buildCurvedSealArtisanalPoster,
  exportMotionReel,
  extractProductCutout,
  buildTextBehindSubjectPoster,
  buildProductPopOutCardPoster,
};
