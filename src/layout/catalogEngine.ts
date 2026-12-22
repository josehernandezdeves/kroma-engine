/**
 * Kroma Prisma Engine (v1.2) — Multi-Page Editorial Catalog & PDF Compiler
 * Genera catálogos editoriales multipágina (4 a 60+ páginas) con:
 *  - Página 1: Portada fotográfica full-bleed
 *  - Página 2: Índice automático + Manifiesto + Tasa BCV
 *  - Páginas 3..N-1: Grillas de productos 2×2 con foto smart-cropped, SKU y precios duales $/Bs.
 *  - Página N: Contraportada de contacto y cierre
 * Une todas las páginas en un único PDF vectorial multipágina vía pdfunite.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ensureReadableForeground, hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import { compileSceneToSvg } from "../compiler/svgCompiler.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { QAReport, SceneGraph, SceneNode } from "../contracts/scene.ts";
import { analyzePhotoSaliency, smartCropPhoto } from "../image/photoIntelligence.ts";
import { buildBcvStamp, formatDualPrice } from "../pricing/bcvPricing.ts";
import { autoRepairScene } from "../qa/visualQaCritic.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";
import { FORMAT_PROFILES } from "./layoutSolver.ts";

export interface CatalogProductItem {
  sku: string;
  category: string;
  name: string;
  description: string;
  priceUsd: number;
  photoPath: string;
}

export interface MultiPageCatalogInput {
  brand: BrandDNA;
  catalogTitle: string;
  editionLabel: string;
  manifesto: string;
  coverPhotoPath: string;
  products: CatalogProductItem[];
  bcvRate: number;
  bcvDate: string;
  workDir: string;
}

export interface CatalogPageResult {
  pageNumber: number;
  kind: "cover" | "toc" | "products" | "back_cover";
  scene: SceneGraph;
  qaReport: QAReport;
}

export interface MultiPageCatalogExport {
  pages: CatalogPageResult[];
  mergedPdfPath: string;
  pageCountVerified: number;
  contactSheetPngPath: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function buildMultiPageCatalog(input: MultiPageCatalogInput): CatalogPageResult[] {
  const profile = FORMAT_PROFILES.flyer_a5;
  const { width, height, safeZone } = profile;
  const innerW = width - safeZone.left - safeZone.right;
  const brand = input.brand;

  const primLch = hexToOklch(brand.palette.primary);
  const darkInk = oklchToHex({ l: 0.15, c: Math.min(0.03, primLch.c * 0.35), h: primLch.h });
  const paperBg = oklchToHex({ l: 0.972, c: 0.01, h: primLch.h });
  const accentDark = ensureReadableForeground(brand.palette.primary, paperBg, 58).color;
  const accentLight = ensureReadableForeground(brand.palette.secondary, darkInk, 60).color;
  const inkOnPaper = ensureReadableForeground("#151412", paperBg, 85).color;
  const mutedOnPaper = ensureReadableForeground("#5a534a", paperBg, 55).color;

  // Paginar productos en páginas de 4 productos (grilla 2×2)
  const productChunks: CatalogProductItem[][] = [];
  for (let i = 0; i < input.products.length; i += 4) {
    productChunks.push(input.products.slice(i, i + 4));
  }

  const totalPages = 2 + productChunks.length + 1; // Cover + TOC + Products + Back
  const pages: CatalogPageResult[] = [];

  const pushPage = (pageNumber: number, kind: CatalogPageResult["kind"], raw: SceneGraph) => {
    const repaired = autoRepairScene(raw, 2);
    pages.push({ pageNumber, kind, scene: repaired.scene, qaReport: repaired.report });
  };

  // ================= PÁGINA 1: PORTADA =================
  {
    const sal = analyzePhotoSaliency(input.coverPhotoPath);
    const cropPath = join(input.workDir, `${brand.brandId}_cat_p01_cover.jpg`);
    smartCropPhoto({
      sourcePath: input.coverPhotoPath,
      outPath: cropPath,
      targetWidth: width,
      targetHeight: height,
      focalPoint: sal.focalPoint,
      harmonizeHex: brand.palette.primary,
      harmonizeStrength: 0.06,
    });

    const nodes: SceneNode[] = [
      {
        id: "cat_cover_photo",
        type: "image",
        role: "product_photo",
        priority: 1,
        zIndex: 1,
        locked: true,
        assetId: "cat_cover_photo",
        src: cropPath,
        fit: "cover",
        focalPoint: sal.focalPoint,
        rect: { x: 0, y: 0, w: width, h: height },
      },
      {
        id: "cat_cover_scrim",
        type: "shape",
        role: "scrim",
        priority: 1,
        zIndex: 3,
        shape: "rect",
        rect: { x: 0, y: 0, w: width, h: height },
        gradient: {
          kind: "linear",
          angleDeg: 180,
          stops: [
            { offset: 0, color: darkInk, opacity: 0.68 },
            { offset: 0.38, color: darkInk, opacity: 0.16 },
            { offset: 0.65, color: darkInk, opacity: 0.65 },
            { offset: 1, color: darkInk, opacity: 0.94 },
          ],
        },
      },
      fitTextNode({
        id: "cat_cover_brand",
        type: "text",
        role: "kicker",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: safeZone.top + 8, w: Math.round(innerW * 0.58), h: 36 },
        text: brand.name.toUpperCase(),
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 28,
          minFontSize: 20,
          maxFontSize: 32,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.16,
          color: "#faf9f5",
          align: "left",
          maxLines: 1,
        },
      }).node,
      fitTextNode({
        id: "cat_cover_edition",
        type: "text",
        role: "badge",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left + Math.round(innerW * 0.6), y: safeZone.top + 10, w: Math.round(innerW * 0.4), h: 32 },
        text: input.editionLabel.toUpperCase(),
        style: {
          fontFamily: "Noto Sans",
          fontSize: 17,
          minFontSize: 13,
          maxFontSize: 19,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: accentLight,
          align: "right",
          maxLines: 1,
        },
      }).node,
      fitTextNode({
        id: "cat_cover_title",
        type: "text",
        role: "headline",
        priority: 5,
        zIndex: 10,
        rect: { x: safeZone.left, y: height - 470, w: innerW, h: 240 },
        text: input.catalogTitle,
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 96,
          minFontSize: 56,
          maxFontSize: 106,
          fontWeight: 700,
          fontStyle: "italic",
          lineHeight: 1.03,
          letterSpacingEm: -0.02,
          color: "#faf9f5",
          align: "left",
          maxLines: 2,
        },
      }).node,
      fitTextNode({
        id: "cat_cover_tagline",
        type: "text",
        role: "subheadline",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: height - 210, w: innerW, h: 64 },
        text: brand.tagline ?? "Catálogo Oficial de Colección",
        style: {
          fontFamily: "Noto Sans",
          fontSize: 24,
          minFontSize: 18,
          maxFontSize: 26,
          fontWeight: 400,
          lineHeight: 1.3,
          letterSpacingEm: 0.02,
          color: "#e6e0d6",
          align: "left",
          maxLines: 2,
        },
      }).node,
      fitTextNode({
        id: "cat_cover_bcv",
        type: "text",
        role: "bcv_stamp",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: height - safeZone.bottom - 34, w: innerW, h: 30 },
        text: `${brand.contact.city ?? ""}  ·  ${buildBcvStamp(input.bcvRate, input.bcvDate)}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 16,
          minFontSize: 13,
          maxFontSize: 18,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.04,
          color: "#d6cfc4",
          align: "left",
          maxLines: 1,
        },
      }).node,
    ];

    pushPage(1, "cover", {
      schemaVersion: "1.0",
      sceneId: `kroma_cat_${brand.brandId}_p01`,
      brandId: brand.brandId,
      brandVersion: brand.version,
      layoutId: "catalog_cover_page",
      format: "flyer_a5",
      polarity: "dark",
      seed: 1201,
      artboard: {
        width,
        height,
        backgroundColor: darkInk,
        safeZone,
        grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
      },
      nodes,
      metadata: { createdAt: new Date().toISOString(), bcvRate: input.bcvRate, bcvDate: input.bcvDate },
    });
  }

  // ================= PÁGINA 2: ÍNDICE + MANIFIESTO =================
  {
    const nodes: SceneNode[] = [
      fitTextNode({
        id: "cat_toc_header",
        type: "text",
        role: "kicker",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: safeZone.top, w: Math.round(innerW * 0.7), h: 28 },
        text: `${brand.name.toUpperCase()}  ·  ${input.catalogTitle.toUpperCase()}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 15,
          minFontSize: 12,
          maxFontSize: 17,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: mutedOnPaper,
          align: "left",
          maxLines: 1,
        },
      }).node,
      fitTextNode({
        id: "cat_toc_folio",
        type: "text",
        role: "badge",
        priority: 3,
        zIndex: 10,
        rect: { x: width - safeZone.right - 90, y: safeZone.top, w: 90, h: 28 },
        text: `02 / ${pad2(totalPages)}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 15,
          minFontSize: 12,
          maxFontSize: 17,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.12,
          color: accentDark,
          align: "right",
          maxLines: 1,
        },
      }).node,
      {
        id: "cat_toc_top_rule",
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 3,
        shape: "line",
        rect: { x: safeZone.left, y: safeZone.top + 38, w: innerW, h: 1 },
        fill: mutedOnPaper,
        opacity: 0.35,
      },
      fitTextNode({
        id: "cat_toc_title",
        type: "text",
        role: "headline",
        priority: 5,
        zIndex: 10,
        rect: { x: safeZone.left, y: safeZone.top + 74, w: innerW, h: 96 },
        text: "Índice & Colección",
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 68,
          minFontSize: 44,
          maxFontSize: 74,
          fontWeight: 700,
          fontStyle: "italic",
          lineHeight: 1.05,
          letterSpacingEm: -0.02,
          color: inkOnPaper,
          align: "left",
          maxLines: 1,
        },
      }).node,
      fitTextNode({
        id: "cat_toc_manifesto",
        type: "text",
        role: "subheadline",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: safeZone.top + 190, w: innerW, h: 150 },
        text: input.manifesto,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 22,
          minFontSize: 17,
          maxFontSize: 24,
          fontWeight: 400,
          lineHeight: 1.48,
          letterSpacingEm: 0,
          color: mutedOnPaper,
          align: "left",
          maxLines: 4,
        },
      }).node,
    ];

    // Listar capítulos automáticos en el índice
    const tocEntries: Array<{ title: string; subtitle: string; page: number }> = [
      { title: "Portada & Edición", subtitle: input.editionLabel, page: 1 },
      ...productChunks.map((chunk, idx) => ({
        title: chunk[0]?.category ?? `Selección ${idx + 1}`,
        subtitle: chunk.map((p) => p.name).join(" · "),
        page: 3 + idx,
      })),
      { title: "Contacto & Pedidos", subtitle: brand.contact.city ?? "Atención directa", page: totalPages },
    ];

    let ty = safeZone.top + 380;
    for (let idx = 0; idx < tocEntries.length; idx++) {
      const entry = tocEntries[idx]!;
      nodes.push(
        fitTextNode({
          id: `cat_toc_num_${idx}`,
          type: "text",
          role: "badge",
          priority: 4,
          zIndex: 10,
          rect: { x: safeZone.left, y: ty, w: 74, h: 42 },
          text: pad2(entry.page),
          style: {
            fontFamily: "Noto Serif Display",
            fontSize: 36,
            minFontSize: 26,
            maxFontSize: 40,
            fontWeight: 700,
            lineHeight: 1.0,
            letterSpacingEm: -0.02,
            color: accentDark,
            align: "left",
            maxLines: 1,
          },
        }).node
      );
      nodes.push(
        fitTextNode({
          id: `cat_toc_entry_${idx}`,
          type: "text",
          role: "menu_item",
          priority: 4,
          zIndex: 10,
          rect: { x: safeZone.left + 88, y: ty, w: innerW - 88, h: 34 },
          text: entry.title,
          style: {
            fontFamily: "Noto Serif Display",
            fontSize: 28,
            minFontSize: 20,
            maxFontSize: 30,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacingEm: 0,
            color: inkOnPaper,
            align: "left",
            maxLines: 1,
          },
        }).node
      );
      nodes.push(
        fitTextNode({
          id: `cat_toc_sub_${idx}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 10,
          rect: { x: safeZone.left + 88, y: ty + 38, w: innerW - 88, h: 30 },
          text: entry.subtitle,
          style: {
            fontFamily: "Noto Sans",
            fontSize: 16,
            minFontSize: 13,
            maxFontSize: 18,
            fontWeight: 400,
            lineHeight: 1.25,
            letterSpacingEm: 0,
            color: mutedOnPaper,
            align: "left",
            maxLines: 1,
          },
        }).node
      );
      nodes.push({
        id: `cat_toc_sep_${idx}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 3,
        shape: "line",
        rect: { x: safeZone.left, y: ty + 82, w: innerW, h: 1 },
        fill: mutedOnPaper,
        opacity: 0.22,
      });
      ty += 108;
    }

    // Sello BCV al pie
    nodes.push(
      fitTextNode({
        id: "cat_toc_bcv",
        type: "text",
        role: "bcv_stamp",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: height - safeZone.bottom - 32, w: innerW, h: 28 },
        text: `Todos los precios expresados en $ USD y Bs. a ${buildBcvStamp(input.bcvRate, input.bcvDate)}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 15,
          minFontSize: 12,
          maxFontSize: 17,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.02,
          color: mutedOnPaper,
          align: "left",
          maxLines: 1,
        },
      }).node
    );

    pushPage(2, "toc", {
      schemaVersion: "1.0",
      sceneId: `kroma_cat_${brand.brandId}_p02`,
      brandId: brand.brandId,
      brandVersion: brand.version,
      layoutId: "catalog_toc_page",
      format: "flyer_a5",
      polarity: "light",
      seed: 1202,
      artboard: {
        width,
        height,
        backgroundColor: paperBg,
        safeZone,
        grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
      },
      nodes,
      metadata: { createdAt: new Date().toISOString(), bcvRate: input.bcvRate, bcvDate: input.bcvDate },
    });
  }

  // ================= PÁGINAS 3..N-1: GRILLA 2×2 DE PRODUCTOS =================
  for (let pIdx = 0; pIdx < productChunks.length; pIdx++) {
    const chunk = productChunks[pIdx]!;
    const pageNum = 3 + pIdx;
    const sectionTitle = chunk[0]?.category ?? `Colección ${pIdx + 1}`;
    const nodes: SceneNode[] = [
      fitTextNode({
        id: `cat_p${pageNum}_header`,
        type: "text",
        role: "kicker",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: safeZone.top, w: Math.round(innerW * 0.72), h: 28 },
        text: `${brand.name.toUpperCase()}  ·  ${sectionTitle.toUpperCase()}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 15,
          minFontSize: 12,
          maxFontSize: 17,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.14,
          color: accentDark,
          align: "left",
          maxLines: 1,
        },
      }).node,
      fitTextNode({
        id: `cat_p${pageNum}_folio`,
        type: "text",
        role: "badge",
        priority: 3,
        zIndex: 10,
        rect: { x: width - safeZone.right - 90, y: safeZone.top, w: 90, h: 28 },
        text: `${pad2(pageNum)} / ${pad2(totalPages)}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 15,
          minFontSize: 12,
          maxFontSize: 17,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.12,
          color: mutedOnPaper,
          align: "right",
          maxLines: 1,
        },
      }).node,
      {
        id: `cat_p${pageNum}_top_rule`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 3,
        shape: "line",
        rect: { x: safeZone.left, y: safeZone.top + 38, w: innerW, h: 1 },
        fill: mutedOnPaper,
        opacity: 0.32,
      },
    ];

    const colGap = 34;
    const rowGap = 40;
    const cardW = Math.floor((innerW - colGap) / 2);
    const gridTopY = safeZone.top + 64;
    const footerY = height - safeZone.bottom - 34;
    const cardH = Math.floor((footerY - gridTopY - rowGap - 18) / 2);
    const photoH = Math.round(cardH * 0.54);

    for (let idx = 0; idx < chunk.length; idx++) {
      const prod = chunk[idx]!;
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = safeZone.left + col * (cardW + colGap);
      const cy = gridTopY + row * (cardH + rowGap);
      const itemSeq = pIdx * 4 + idx + 1;
      const dual = formatDualPrice(prod.priceUsd, input.bcvRate, "exact_2dec");

      // Foto smart-cropped exacta al tamaño de tarjeta
      const sal = analyzePhotoSaliency(prod.photoPath);
      const cropPath = join(input.workDir, `${brand.brandId}_cat_p${pageNum}_i${idx}.jpg`);
      smartCropPhoto({
        sourcePath: prod.photoPath,
        outPath: cropPath,
        targetWidth: cardW,
        targetHeight: photoH,
        focalPoint: sal.focalPoint,
        harmonizeHex: brand.palette.primary,
        harmonizeStrength: 0.04,
      });

      nodes.push({
        id: `cat_photo_${itemSeq}`,
        type: "image",
        role: "product_photo",
        priority: 2,
        zIndex: 4,
        assetId: `cat_photo_${itemSeq}`,
        src: cropPath,
        fit: "cover",
        focalPoint: sal.focalPoint,
        rect: { x: cx, y: cy, w: cardW, h: photoH },
      });

      // SKU kicker
      nodes.push(
        fitTextNode({
          id: `cat_sku_${itemSeq}`,
          type: "text",
          role: "kicker",
          priority: 3,
          zIndex: 10,
          rect: { x: cx, y: cy + photoH + 14, w: cardW, h: 22 },
          text: `${prod.sku.toUpperCase()}  ·  ${prod.category.toUpperCase()}`,
          style: {
            fontFamily: "Noto Sans",
            fontSize: 13,
            minFontSize: 11,
            maxFontSize: 14,
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacingEm: 0.12,
            color: accentDark,
            align: "left",
            maxLines: 1,
          },
        }).node
      );

      // Nombre del producto
      nodes.push(
        fitTextNode({
          id: `cat_name_${itemSeq}`,
          type: "text",
          role: "menu_item",
          priority: 5,
          zIndex: 10,
          rect: { x: cx, y: cy + photoH + 40, w: cardW, h: 36 },
          text: prod.name,
          style: {
            fontFamily: "Noto Serif Display",
            fontSize: 28,
            minFontSize: 20,
            maxFontSize: 30,
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacingEm: -0.01,
            color: inkOnPaper,
            align: "left",
            maxLines: 1,
          },
        }).node
      );

      // Descripción breve
      nodes.push(
        fitTextNode({
          id: `cat_desc_${itemSeq}`,
          type: "text",
          role: "body",
          priority: 3,
          zIndex: 10,
          rect: { x: cx, y: cy + photoH + 82, w: cardW, h: 56 },
          text: prod.description,
          style: {
            fontFamily: "Noto Sans",
            fontSize: 16,
            minFontSize: 13,
            maxFontSize: 17,
            fontWeight: 400,
            lineHeight: 1.35,
            letterSpacingEm: 0,
            color: mutedOnPaper,
            align: "left",
            maxLines: 2,
          },
        }).node
      );

      // Precio USD + Bs. BCV alineados abajo de la tarjeta
      const priceY = cy + cardH - 42;
      nodes.push(
        fitTextNode({
          id: `cat_price_usd_${itemSeq}`,
          type: "text",
          role: "price_primary",
          priority: 5,
          zIndex: 10,
          rect: { x: cx, y: priceY, w: Math.round(cardW * 0.44), h: 38 },
          text: dual.usdText,
          style: {
            fontFamily: "Noto Serif Display",
            fontSize: 32,
            minFontSize: 22,
            maxFontSize: 34,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacingEm: -0.01,
            color: accentDark,
            align: "left",
            maxLines: 1,
          },
        }).node
      );

      nodes.push(
        fitTextNode({
          id: `cat_price_bs_${itemSeq}`,
          type: "text",
          role: "price_secondary",
          priority: 4,
          zIndex: 10,
          rect: { x: cx + Math.round(cardW * 0.46), y: priceY + 8, w: Math.round(cardW * 0.54), h: 28 },
          text: dual.bsText,
          style: {
            fontFamily: "Noto Sans",
            fontSize: 16,
            minFontSize: 13,
            maxFontSize: 18,
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacingEm: 0.02,
            color: mutedOnPaper,
            align: "right",
            maxLines: 1,
          },
        }).node
      );
    }

    // Pie corriente + BCV
    nodes.push(
      fitTextNode({
        id: `cat_p${pageNum}_footer`,
        type: "text",
        role: "footer",
        priority: 3,
        zIndex: 10,
        rect: { x: safeZone.left, y: footerY, w: Math.round(innerW * 0.5), h: 28 },
        text: `${brand.contact.instagram ?? ""}  ·  ${brand.contact.city ?? ""}`.trim(),
        style: {
          fontFamily: "Noto Sans",
          fontSize: 14,
          minFontSize: 12,
          maxFontSize: 16,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.02,
          color: inkOnPaper,
          align: "left",
          maxLines: 1,
        },
      }).node
    );
    nodes.push(
      fitTextNode({
        id: `cat_p${pageNum}_bcv`,
        type: "text",
        role: "bcv_stamp",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left + Math.round(innerW * 0.52), y: footerY, w: Math.round(innerW * 0.48), h: 28 },
        text: buildBcvStamp(input.bcvRate, input.bcvDate),
        style: {
          fontFamily: "Noto Sans",
          fontSize: 14,
          minFontSize: 12,
          maxFontSize: 16,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.02,
          color: mutedOnPaper,
          align: "right",
          maxLines: 1,
        },
      }).node
    );

    pushPage(pageNum, "products", {
      schemaVersion: "1.0",
      sceneId: `kroma_cat_${brand.brandId}_p${pad2(pageNum)}`,
      brandId: brand.brandId,
      brandVersion: brand.version,
      layoutId: "catalog_products_grid_2x2",
      format: "flyer_a5",
      polarity: "light",
      seed: 1200 + pageNum,
      artboard: {
        width,
        height,
        backgroundColor: paperBg,
        safeZone,
        grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
      },
      nodes,
      metadata: { createdAt: new Date().toISOString(), bcvRate: input.bcvRate, bcvDate: input.bcvDate },
    });
  }

  // ================= PÁGINA N: CONTRAPORTADA =================
  {
    const nodes: SceneNode[] = [
      {
        id: "cat_back_frame",
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: 40, y: 40, w: width - 80, h: height - 80 },
        stroke: accentLight,
        strokeWidth: 1.2,
        opacity: 0.45,
      },
      fitTextNode({
        id: "cat_back_kicker",
        type: "text",
        role: "kicker",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: 380, w: innerW, h: 32 },
        text: "PEDIDOS & RESERVACIONES",
        style: {
          fontFamily: "Noto Sans",
          fontSize: 18,
          minFontSize: 14,
          maxFontSize: 20,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacingEm: 0.2,
          color: accentLight,
          align: "center",
          maxLines: 1,
        },
      }).node,
      fitTextNode({
        id: "cat_back_brand",
        type: "text",
        role: "headline",
        priority: 5,
        zIndex: 10,
        rect: { x: safeZone.left, y: 440, w: innerW, h: 120 },
        text: brand.name,
        style: {
          fontFamily: "Noto Serif Display",
          fontSize: 88,
          minFontSize: 54,
          maxFontSize: 96,
          fontWeight: 700,
          fontStyle: "italic",
          lineHeight: 1.05,
          letterSpacingEm: -0.02,
          color: "#faf9f5",
          align: "center",
          maxLines: 1,
        },
      }).node,
      fitTextNode({
        id: "cat_back_tagline",
        type: "text",
        role: "subheadline",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left + 60, y: 580, w: innerW - 120, h: 80 },
        text: brand.tagline ?? "",
        style: {
          fontFamily: "Noto Sans",
          fontSize: 24,
          minFontSize: 18,
          maxFontSize: 26,
          fontWeight: 400,
          lineHeight: 1.35,
          letterSpacingEm: 0.02,
          color: "#d6cfc4",
          align: "center",
          maxLines: 2,
        },
      }).node,
      fitTextNode({
        id: "cat_back_contact",
        type: "text",
        role: "body",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: 740, w: innerW, h: 130 },
        text: `${brand.contact.instagram ?? ""}\n${brand.contact.whatsapp ?? ""}\n${brand.contact.city ?? ""}`.trim(),
        style: {
          fontFamily: "Noto Sans",
          fontSize: 24,
          minFontSize: 18,
          maxFontSize: 26,
          fontWeight: 600,
          lineHeight: 1.55,
          letterSpacingEm: 0.04,
          color: "#faf9f5",
          align: "center",
          maxLines: 3,
        },
      }).node,
      fitTextNode({
        id: "cat_back_bcv",
        type: "text",
        role: "bcv_stamp",
        priority: 4,
        zIndex: 10,
        rect: { x: safeZone.left, y: height - safeZone.bottom - 40, w: innerW, h: 30 },
        text: `${input.editionLabel}  ·  ${buildBcvStamp(input.bcvRate, input.bcvDate)}`,
        style: {
          fontFamily: "Noto Sans",
          fontSize: 15,
          minFontSize: 12,
          maxFontSize: 17,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacingEm: 0.05,
          color: "#c8c0b4",
          align: "center",
          maxLines: 1,
        },
      }).node,
    ];

    pushPage(totalPages, "back_cover", {
      schemaVersion: "1.0",
      sceneId: `kroma_cat_${brand.brandId}_p${pad2(totalPages)}`,
      brandId: brand.brandId,
      brandVersion: brand.version,
      layoutId: "catalog_back_cover_page",
      format: "flyer_a5",
      polarity: "dark",
      seed: 1299,
      artboard: {
        width,
        height,
        backgroundColor: darkInk,
        safeZone,
        grid: { kind: "modular", columns: 6, rows: 10, gutter: 20, margin: safeZone },
      },
      nodes,
      metadata: { createdAt: new Date().toISOString(), bcvRate: input.bcvRate, bcvDate: input.bcvDate },
    });
  }

  return pages;
}

/**
 * Compila todas las páginas del catálogo a PDF vectorial, las une en un solo PDF multipágina
 * con pdfunite y genera una hoja de contacto PNG para inspección visual.
 */
export function exportMultiPageCatalogPdf(params: {
  pages: CatalogPageResult[];
  outDir: string;
  fileBaseName: string;
}): MultiPageCatalogExport {
  const { pages, outDir, fileBaseName } = params;
  mkdirSync(outDir, { recursive: true });
  const pagesDir = join(outDir, "_pages");
  mkdirSync(pagesDir, { recursive: true });

  const pdfPaths: string[] = [];
  const pngPaths: string[] = [];

  for (const p of pages) {
    const base = `p${pad2(p.pageNumber)}-${p.kind}`;
    const svgPath = join(pagesDir, `${base}.svg`);
    const pdfPath = join(pagesDir, `${base}.pdf`);
    const pngPath = join(pagesDir, `${base}.png`);
    writeFileSync(svgPath, compileSceneToSvg(p.scene), "utf-8");
    execFileSync("rsvg-convert", ["-f", "pdf", "-o", pdfPath, svgPath]);
    execFileSync("rsvg-convert", ["-f", "png", "-w", "720", "-o", pngPath, svgPath]);
    pdfPaths.push(pdfPath);
    pngPaths.push(pngPath);
  }

  // Unir en un único PDF vectorial multipágina
  const mergedPdfPath = join(outDir, `${fileBaseName}.pdf`);
  execFileSync("pdfunite", [...pdfPaths, mergedPdfPath]);

  // Verificar conteo de páginas con pdfinfo
  const info = execFileSync("pdfinfo", [mergedPdfPath], { encoding: "utf-8" });
  const m = info.match(/Pages:\s+(\d+)/);
  const pageCountVerified = m?.[1] ? Number.parseInt(m[1], 10) : pages.length;

  // Generar hoja de contacto 3×2 de todas las páginas
  const contactSheetPngPath = join(outDir, `${fileBaseName}-contact-sheet.png`);
  execFileSync("python3", [
    "-c",
    `
import sys, math
from PIL import Image
imgs = [Image.open(p).convert("RGB") for p in sys.argv[2:]]
cols = min(3, len(imgs))
rows = math.ceil(len(imgs) / cols)
tw, th = 460, 650
pad = 24
sheet = Image.new("RGB", (cols * tw + (cols + 1) * pad, rows * th + (rows + 1) * pad), (32, 30, 28))
for idx, im in enumerate(imgs):
    r, c = divmod(idx, cols)
    resized = im.resize((tw, th), Image.Resampling.LANCZOS)
    sheet.paste(resized, (pad + c * (tw + pad), pad + r * (th + pad)))
sheet.save(sys.argv[1], "PNG", optimize=True)
`,
    contactSheetPngPath,
    ...pngPaths,
  ]);

  return {
    pages,
    mergedPdfPath,
    pageCountVerified,
    contactSheetPngPath,
  };
}
