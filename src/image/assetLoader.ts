/**
 * Kroma Render Core (KRC) — Local Asset & Optical Vector SVG Logo Engine
 * Embebe imágenes locales como Data URI y calcula el bounding box REAL de tinta
 * de cualquier logo SVG (eliminando márgenes invisibles del viewBox 24x24)
 * para garantizar tamaño óptico exacto y alineación perfecta con la grilla.
 */

import { existsSync, readFileSync } from "node:fs";
import { extname } from "node:path";

export function fileToDataUri(filePath: string): string {
  if (!existsSync(filePath)) return filePath;
  const ext = extname(filePath).toLowerCase();
  const mime =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".svg"
          ? "image/svg+xml"
          : "image/jpeg";
  const b64 = readFileSync(filePath).toString("base64");
  return `data:${mime};base64,${b64}`;
}

/**
 * Analizador ligero de comandos SVG path (M/m, L/l, H/h, V/v, C/c, S/s, Q/q, T/t, A/a)
 * para estimar el bounding box real de la tinta visible dentro del viewBox.
 */
function computeSvgInkBounds(svgContent: string): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} | null {
  const pathMatches = [...svgContent.matchAll(/d="([^"]+)"/g)];
  if (pathMatches.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const track = (x: number, y: number) => {
    if (Number.isFinite(x) && Number.isFinite(y)) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  };

  for (const m of pathMatches) {
    const d = m[1]!;
    const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
    if (!tokens) continue;

    let i = 0;
    let cmd = "";
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;

    const nextNum = () => Number(tokens[i++] ?? 0);

    while (i < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[i]!)) {
        cmd = tokens[i++]!;
      }
      const rel = cmd === cmd.toLowerCase();
      const upper = cmd.toUpperCase();

      if (upper === "Z") {
        cx = sx;
        cy = sy;
      } else if (upper === "M" || upper === "L" || upper === "T") {
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        cx = x;
        cy = y;
        if (upper === "M") {
          sx = cx;
          sy = cy;
          cmd = rel ? "l" : "L";
        }
        track(cx, cy);
      } else if (upper === "H") {
        cx = nextNum() + (rel ? cx : 0);
        track(cx, cy);
      } else if (upper === "V") {
        cy = nextNum() + (rel ? cy : 0);
        track(cx, cy);
      } else if (upper === "C") {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x2 = nextNum() + (rel ? cx : 0);
        const y2 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        track(x1, y1);
        track(x2, y2);
        cx = x;
        cy = y;
        track(cx, cy);
      } else if (upper === "S" || upper === "Q") {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        track(x1, y1);
        cx = x;
        cy = y;
        track(cx, cy);
      } else if (upper === "A") {
        nextNum(); // rx
        nextNum(); // ry
        nextNum(); // rot
        nextNum(); // large-arc
        nextNum(); // sweep
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        cx = x;
        cy = y;
        track(cx, cy);
      } else {
        i++;
      }
    }
  }

  if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) return null;
  return { minX, minY, maxX, maxY };
}

/**
 * Carga un logo SVG local, recorta ópticamente su padding invisible usando su
 * bounding box real de tinta, y lo escala exactamente dentro de (targetW, targetH)
 * respetando alineación horizontal ("left" | "center" | "right") y centrado vertical.
 */
export function loadVectorLogoInline(
  svgPath: string,
  targetW: number,
  targetH: number,
  fillOverride?: string,
  align: "left" | "center" | "right" | boolean = "left"
): string {
  const raw = readFileSync(svgPath, "utf-8");
  const vbMatch = raw.match(/viewBox="([^"]+)"/);
  let minX = 0;
  let minY = 0;
  let vbW = 24;
  let vbH = 24;

  const ink = computeSvgInkBounds(raw);
  if (ink) {
    minX = ink.minX;
    minY = ink.minY;
    vbW = ink.maxX - ink.minX;
    vbH = ink.maxY - ink.minY;
  } else if (vbMatch && vbMatch[1]) {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every((n) => !Number.isNaN(n))) {
      [minX, minY, vbW, vbH] = parts as [number, number, number, number];
    }
  }

  const innerMatch = raw.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  let inner = innerMatch ? innerMatch[1]!.trim() : "";
  inner = inner.replace(/<title>[\s\S]*?<\/title>/gi, "");
  if (fillOverride) {
    inner = inner.replace(/fill="[^"]*"/gi, `fill="${fillOverride}"`);
    inner = `<g fill="${fillOverride}">${inner}</g>`;
  }

  const scale = Math.min(targetW / vbW, targetH / vbH);
  const renderedW = vbW * scale;
  const renderedH = vbH * scale;

  const horizAlign = typeof align === "boolean" ? "left" : align;
  const offsetX =
    horizAlign === "center"
      ? (targetW - renderedW) * 0.5 - minX * scale
      : horizAlign === "right"
        ? targetW - renderedW - minX * scale
        : -minX * scale;
  const offsetY = (targetH - renderedH) * 0.5 - minY * scale;

  return `<g transform="translate(${offsetX.toFixed(2)},${offsetY.toFixed(2)}) scale(${scale.toFixed(4)})">${inner}</g>`;
}
