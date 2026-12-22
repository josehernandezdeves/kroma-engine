/**
 * Kroma Prisma Engine (v1.7) — Hybrid Playwright/Chromium Renderer & Worker Pool
 * Renderiza cualquier SceneGraph a HTML5/CSS3 con fidelidad editorial completa:
 *  - Glassmorphism real (`backdrop-filter: blur() saturate()`)
 *  - Acabados físicos reales: Foil Metálico (oro, plata, cobre) y Letterpress Deboss
 *  - Fuentes variables (`font-variation-settings`) y ligaduras OpenType (`liga`, `kern`)
 *  - Exportación PNG 2x / 3x / 4x + PDF vectorial con fuentes embebidas
 */

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, extname } from "node:path";
import { chromium, type Browser } from "playwright";
import type { ImageNode, SceneGraph, ShapeNode, TextNode } from "../contracts/scene.ts";

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toDataUri(filePath: string): string {
  if (filePath.startsWith("data:") || filePath.startsWith("http")) return filePath;
  if (!existsSync(filePath)) return filePath;
  const ext = extname(filePath).toLowerCase();
  const mime =
    ext === ".png"
      ? "image/png"
      : ext === ".svg"
        ? "image/svg+xml"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
  return `data:${mime};base64,${readFileSync(filePath).toString("base64")}`;
}

function foilGradientCss(finish: "foil_gold" | "foil_silver" | "foil_copper"): string {
  if (finish === "foil_silver") {
    return "linear-gradient(128deg, #8e959c 0%, #e8edf2 24%, #ffffff 42%, #9aa2aa 64%, #eef2f5 84%, #7a828a 100%)";
  }
  if (finish === "foil_copper") {
    return "linear-gradient(128deg, #7c3d22 0%, #d9895b 26%, #f8cfb2 45%, #a85632 68%, #e69d72 86%, #6e331a 100%)";
  }
  // foil_gold
  return "linear-gradient(128deg, #9a7228 0%, #e6c675 24%, #fff1be 44%, #b58932 65%, #f0d589 84%, #87601c 100%)";
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16) || 0;
  const g = Number.parseInt(clean.slice(2, 4), 16) || 0;
  const b = Number.parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderGradientCss(node: ShapeNode): string {
  const g = node.gradient!;
  const stops = g.stops
    .map((s) => `${hexToRgba(s.color, s.opacity ?? 1)} ${Math.round(s.offset * 100)}%`)
    .join(", ");
  if (g.kind === "radial") {
    return `radial-gradient(circle, ${stops})`;
  }
  return `linear-gradient(${g.angleDeg ?? 180}deg, ${stops})`;
}

function renderShapeHtml(node: ShapeNode): string {
  const { rect } = node;
  const styles: string[] = [
    "position:absolute",
    `left:${rect.x}px`,
    `top:${rect.y}px`,
    `width:${rect.w}px`,
    `height:${rect.h}px`,
    `z-index:${node.zIndex}`,
    "box-sizing:border-box",
  ];

  if (node.opacity !== undefined) styles.push(`opacity:${node.opacity}`);
  if (node.mixBlendMode && node.mixBlendMode !== "normal") {
    styles.push(`mix-blend-mode:${node.mixBlendMode}`);
  }
  if (node.rotationDeg) styles.push(`transform:rotate(${node.rotationDeg}deg)`);

  if (node.shape === "circle") {
    styles.push("border-radius:50%");
  } else if (node.radius) {
    styles.push(`border-radius:${node.radius}px`);
  }

  if (node.gradient) {
    styles.push(`background:${renderGradientCss(node)}`);
  } else if (node.fill) {
    styles.push(`background:${node.fill}`);
  }

  if (node.stroke && node.strokeWidth) {
    const styleType = node.strokeDasharray ? "dashed" : "solid";
    styles.push(`border:${node.strokeWidth}px ${styleType} ${node.stroke}`);
  }

  if (node.hardShadow) {
    styles.push(
      `box-shadow:${node.hardShadow.dx}px ${node.hardShadow.dy}px 0 ${node.hardShadow.color}`
    );
  }

  if (node.backdropBlurPx && node.backdropBlurPx > 0) {
    styles.push(
      `backdrop-filter:blur(${node.backdropBlurPx}px) saturate(145%)`,
      `-webkit-backdrop-filter:blur(${node.backdropBlurPx}px) saturate(145%)`,
      "box-shadow:0 24px 60px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.28)"
    );
  }

  if (node.physicalFinish && node.physicalFinish.startsWith("foil_") && node.stroke) {
    styles.push(
      `border-image:${foilGradientCss(node.physicalFinish as "foil_gold")} 1`,
      "filter:drop-shadow(0 1px 1px rgba(0,0,0,0.55))"
    );
  }

  if (node.shape === "path" && node.pathData) {
    return `<svg style="position:absolute;left:0;top:0;width:100%;height:100%;z-index:${node.zIndex};pointer-events:none;overflow:visible"><path d="${node.pathData}" fill="${node.fill ?? "none"}" stroke="${node.stroke ?? "none"}" stroke-width="${node.strokeWidth ?? 0}" opacity="${node.opacity ?? 1}"/></svg>`;
  }

  return `<div id="${escHtml(node.id)}" style="${styles.join(";")}"></div>`;
}

function renderTextHtml(node: TextNode): string {
  const { rect, style } = node;
  const lines =
    node.wrappedLines && node.wrappedLines.length > 0
      ? node.wrappedLines
      : [style.uppercase ? node.text.toUpperCase() : node.text];

  const styles: string[] = [
    "position:absolute",
    `left:${rect.x}px`,
    `top:${rect.y}px`,
    `width:${rect.w}px`,
    `height:${rect.h}px`,
    `z-index:${node.zIndex}`,
    `font-family:'${style.fontFamily}', sans-serif`,
    `font-size:${style.fontSize}px`,
    `font-weight:${style.fontWeight}`,
    `font-style:${style.fontStyle ?? "normal"}`,
    `line-height:${style.lineHeight}`,
    `letter-spacing:${style.letterSpacingEm}em`,
    `text-align:${style.align}`,
    `color:${style.color}`,
    "font-feature-settings:'liga' 1, 'kern' 1, 'dlig' 1",
    "white-space:pre-line",
    "margin:0",
    "padding:0",
  ];

  if (style.tabularNums) styles.push("font-variant-numeric:tabular-nums");
  if (node.opacity !== undefined) styles.push(`opacity:${node.opacity}`);
  if (node.rotationDeg) styles.push(`transform:rotate(${node.rotationDeg}deg)`);
  if (node.fontVariationSettings) {
    styles.push(`font-variation-settings:${node.fontVariationSettings}`);
  }

  // Acabado físico: Foil Metálico Real (Oro / Plata / Cobre)
  if (node.physicalFinish && node.physicalFinish.startsWith("foil_")) {
    const isCopper = node.physicalFinish === "foil_copper";
    const foilShadow = isCopper
      ? "drop-shadow(0 0.8px 0.6px rgba(65,30,14,0.22))"
      : "drop-shadow(0 1.5px 2px rgba(0,0,0,0.42))";
    styles.push(
      `background:${foilGradientCss(node.physicalFinish as "foil_gold")}`,
      "-webkit-background-clip:text",
      "background-clip:text",
      "-webkit-text-fill-color:transparent",
      `filter:${foilShadow}`
    );
  } else if (node.physicalFinish === "letterpress") {
    // Acabado físico: Letterpress Deboss (grabado en relieve hundido sobre papel de algodón)
    styles.push(
      "text-shadow:0 1.5px 0 rgba(255,255,255,0.82), 0 -1px 1px rgba(20,16,12,0.34)"
    );
  }

  // Knockout Text en CSS real
  if (node.knockoutImageSrc) {
    styles.push(
      `background-image:url('${toDataUri(node.knockoutImageSrc)}')`,
      "background-size:cover",
      "background-position:center",
      "-webkit-background-clip:text",
      "background-clip:text",
      "-webkit-text-fill-color:transparent"
    );
  }

  return `<div id="${escHtml(node.id)}" style="${styles.join(";")}">${lines.map(escHtml).join("<br/>")}</div>`;
}

function renderImageHtml(node: ImageNode): string {
  const { rect } = node;
  const styles: string[] = [
    "position:absolute",
    `left:${rect.x}px`,
    `top:${rect.y}px`,
    `width:${rect.w}px`,
    `height:${rect.h}px`,
    `z-index:${node.zIndex}`,
    `object-fit:${node.fit}`,
    `object-position:${Math.round(node.focalPoint.x * 100)}% ${Math.round(node.focalPoint.y * 100)}%`,
    "display:block",
  ];
  if (node.radius) styles.push(`border-radius:${node.radius}px`);
  if (node.opacity !== undefined) styles.push(`opacity:${node.opacity}`);
  if (node.rotationDeg) styles.push(`transform:rotate(${node.rotationDeg}deg)`);

  return `<img id="${escHtml(node.id)}" src="${toDataUri(node.src)}" style="${styles.join(";")}" />`;
}

/** Compila un SceneGraph completo a un documento HTML5/CSS3 de alta fidelidad para Chromium */
export function compileSceneToHtml(scene: SceneGraph): string {
  const { width, height, backgroundColor, paperGrain } = scene.artboard;
  const sorted = [...scene.nodes].sort((a, b) => a.zIndex - b.zIndex);

  const elements = sorted.map((n) => {
    if (n.type === "shape") return renderShapeHtml(n);
    if (n.type === "text") return renderTextHtml(n);
    if (n.type === "image") return renderImageHtml(n);
    if (n.type === "logo") {
      if (n.svgInline) {
        return `<div id="${escHtml(n.id)}" style="position:absolute;left:${n.rect.x}px;top:${n.rect.y}px;z-index:${n.zIndex}">${n.svgInline}</div>`;
      }
      return `<img id="${escHtml(n.id)}" src="${toDataUri(n.src)}" style="position:absolute;left:${n.rect.x}px;top:${n.rect.y}px;width:${n.rect.w}px;height:${n.rect.h}px;object-fit:contain;z-index:${n.zIndex}" />`;
    }
    return "";
  });

  const grainOverlay =
    paperGrain && paperGrain > 0
      ? `<svg style="position:absolute;inset:0;width:100%;height:100%;z-index:999;pointer-events:none;opacity:${paperGrain};mix-blend-mode:multiply">
          <filter id="k_grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
          <rect width="100%" height="100%" filter="url(#k_grain)"/>
        </svg>`
      : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
  html, body { margin: 0; padding: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: ${backgroundColor}; }
  #artboard { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; background: ${backgroundColor}; }
</style>
</head>
<body>
  <div id="artboard">
    ${elements.join("\n    ")}
    ${grainOverlay}
  </div>
</body>
</html>`;
}

/**
 * Pool persistente de Chromium Headless (Playwright) para renderizado ultra-rápido
 * en PNG 2x/3x/4x y PDF vectorial con fuentes embebidas.
 */
export class ChromiumRenderPool {
  private browser: Browser | null = null;

  async init(): Promise<void> {
    if (!this.browser) {
      this.browser = await chromium.launch({ headless: true });
    }
  }

  async renderScene(params: {
    scene: SceneGraph;
    outPngPath?: string;
    outPdfPath?: string;
    deviceScaleFactor?: number; // 2 = Retina 2x, 3 = Ultra 3x
  }): Promise<{ elapsedMs: number; pngPath?: string; pdfPath?: string }> {
    const t0 = performance.now();
    await this.init();
    const { width, height } = params.scene.artboard;
    const scale = params.deviceScaleFactor ?? 2;

    const context = await this.browser!.newContext({
      viewport: { width, height },
      deviceScaleFactor: scale,
    });
    const page = await context.newPage();
    const html = compileSceneToHtml(params.scene);
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    if (params.outPngPath) {
      mkdirSync(dirname(params.outPngPath), { recursive: true });
      await page.screenshot({ path: params.outPngPath, type: "png" });
    }
    if (params.outPdfPath) {
      mkdirSync(dirname(params.outPdfPath), { recursive: true });
      await page.pdf({
        path: params.outPdfPath,
        width: `${width}px`,
        height: `${height}px`,
        printBackground: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
      });
    }

    await context.close();
    return {
      elapsedMs: Math.round((performance.now() - t0) * 100) / 100,
      pngPath: params.outPngPath,
      pdfPath: params.outPdfPath,
    };
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
