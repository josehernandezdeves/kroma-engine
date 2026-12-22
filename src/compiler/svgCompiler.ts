/**
 * Kroma Render Core (KRC) — Pure Vector SVG Compiler
 * Traduce un SceneGraph declarativo en un SVG de precisión Illustrator
 * listo para rsvg-convert (PDF vectorial + PNG 2x/3x), web preview o edición.
 */

import { existsSync } from "node:fs";
import { hexToRgb01 } from "../color/colorEngine.ts";
import type {
  LogoNode,
  SceneGraph,
  ShapeNode,
  TextNode,
} from "../contracts/scene.ts";
import { fileToDataUri } from "../image/assetLoader.ts";

function escXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function renderGradientDef(id: string, shape: ShapeNode): string {
  const g = shape.gradient;
  if (!g) return "";
  const stops = g.stops
    .map((s) => {
      const op = s.opacity !== undefined ? ` stop-opacity="${s.opacity}"` : "";
      return `<stop offset="${Math.round(s.offset * 100)}%" stop-color="${s.color}"${op}/>`;
    })
    .join("");
  if (g.kind === "radial") {
    return `<radialGradient id="${id}" cx="50%" cy="50%" r="50%">${stops}</radialGradient>`;
  }
  // CSS angle convention: 180deg = top-to-bottom (y1=0% -> y2=100%), 90deg = left-to-right
  const angle = ((g.angleDeg ?? 180) * Math.PI) / 180;
  const x1 = (50 - Math.sin(angle) * 50).toFixed(1);
  const y1 = (50 + Math.cos(angle) * 50).toFixed(1);
  const x2 = (50 + Math.sin(angle) * 50).toFixed(1);
  const y2 = (50 - Math.cos(angle) * 50).toFixed(1);
  return `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stops}</linearGradient>`;
}

function renderShape(node: ShapeNode, gradId?: string): string {
  const fillAttr = gradId ? `url(#${gradId})` : (node.fill ?? "none");
  const strokeAttr = node.stroke
    ? ` stroke="${node.stroke}" stroke-width="${node.strokeWidth ?? 1}"`
    : "";
  const dashAttr = node.strokeDasharray
    ? ` stroke-dasharray="${node.strokeDasharray}"`
    : "";
  const opAttr = node.opacity !== undefined ? ` opacity="${node.opacity}"` : "";
  const blendAttr =
    node.mixBlendMode && node.mixBlendMode !== "normal"
      ? ` style="mix-blend-mode:${node.mixBlendMode}"`
      : "";
  const cx = node.rect.x + node.rect.w * 0.5;
  const cy = node.rect.y + node.rect.h * 0.5;
  const rotAttr =
    node.rotationDeg && node.rotationDeg !== 0
      ? ` transform="rotate(${node.rotationDeg} ${cx.toFixed(1)} ${cy.toFixed(1)})"`
      : "";

  let shadowEl = "";
  if (node.hardShadow && node.shape === "rect") {
    const rx = node.radius ?? 0;
    shadowEl = `<rect x="${node.rect.x + node.hardShadow.dx}" y="${node.rect.y + node.hardShadow.dy}" width="${node.rect.w}" height="${node.rect.h}" rx="${rx}" fill="${node.hardShadow.color}"${rotAttr}/>`;
  }

  if (node.shape === "circle") {
    const rx = node.rect.w * 0.5;
    const ry = node.rect.h * 0.5;
    return `${shadowEl}<ellipse id="${node.id}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fillAttr}"${strokeAttr}${dashAttr}${opAttr}${blendAttr}${rotAttr}/>`;
  }
  if (node.shape === "line") {
    const x2 = node.rect.x + node.rect.w;
    const y2 = node.rect.y + (node.rect.w === 0 ? node.rect.h : 0);
    return `<line id="${node.id}" x1="${node.rect.x}" y1="${node.rect.y}" x2="${x2}" y2="${y2}" stroke="${node.stroke ?? node.fill ?? "#334155"}" stroke-width="${node.strokeWidth ?? 1}"${dashAttr}${opAttr}${blendAttr}/>`;
  }
  if (node.shape === "path" && node.pathData) {
    return `${shadowEl}<path id="${node.id}" d="${node.pathData}" fill="${fillAttr}"${strokeAttr}${dashAttr}${opAttr}${blendAttr}${rotAttr}/>`;
  }
  const rx = node.radius ?? (node.shape === "pill" ? node.rect.h * 0.5 : 0);
  return `${shadowEl}<rect id="${node.id}" x="${node.rect.x}" y="${node.rect.y}" width="${node.rect.w}" height="${node.rect.h}" rx="${rx}" fill="${fillAttr}"${strokeAttr}${dashAttr}${opAttr}${blendAttr}${rotAttr}/>`;
}

function renderText(node: TextNode, defs: string[]): string {
  const { style, rect } = node;
  const trackingPx = (style.letterSpacingEm * style.fontSize).toFixed(2);
  const tabular = style.tabularNums ? ` font-variant-numeric="tabular-nums"` : "";
  const italicAttr = style.fontStyle === "italic" ? ` font-style="italic"` : "";
  const opAttr = node.opacity !== undefined ? ` opacity="${node.opacity.toFixed(3)}"` : "";
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const rotAttr =
    node.rotationDeg && node.rotationDeg !== 0
      ? ` transform="rotate(${node.rotationDeg} ${cx.toFixed(1)} ${cy.toFixed(1)})"`
      : "";

  // Relleno fotográfico Knockout Text (<pattern>) si knockoutImageSrc está presente
  let fillAttr = style.color;
  if (node.knockoutImageSrc) {
    const pid = `kpat_${node.id}`;
    const href =
      !node.knockoutImageSrc.startsWith("data:") &&
      !node.knockoutImageSrc.startsWith("http") &&
      existsSync(node.knockoutImageSrc)
        ? fileToDataUri(node.knockoutImageSrc)
        : node.knockoutImageSrc;
    defs.push(
      `<pattern id="${pid}" patternUnits="userSpaceOnUse" x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}"><image href="${escXml(href)}" x="0" y="0" width="${rect.w}" height="${rect.h}" preserveAspectRatio="xMidYMid slice"/></pattern>`
    );
    fillAttr = `url(#${pid})`;
  }

  // Texto curvo / sello circular con trigonometría exacta por glifo (100% compatible con rsvg-convert, PDF, Illustrator y Figma)
  if (node.curvedArc) {
    const { cx: acx, cy: acy, r, centerAngleDeg } = node.curvedArc;
    const displayText = style.uppercase ? node.text.toUpperCase() : node.text;
    const chars = [...displayText];
    const autoStepDeg =
      ((style.fontSize * (0.64 + style.letterSpacingEm)) / Math.max(20, r)) * (180 / Math.PI);
    const stepDeg = node.curvedArc.stepDeg ?? autoStepDeg;
    const totalSpan = stepDeg * Math.max(0, chars.length - 1);
    const startDeg = centerAngleDeg - totalSpan / 2;

    const glyphs = chars
      .map((ch, idx) => {
        const deg = startDeg + idx * stepDeg;
        const rad = (deg * Math.PI) / 180;
        const gx = acx + r * Math.cos(rad);
        const gy = acy + r * Math.sin(rad);
        const rot = deg + 90;
        return `<text x="${gx.toFixed(1)}" y="${gy.toFixed(1)}" text-anchor="middle" dominant-baseline="central" transform="rotate(${rot.toFixed(1)} ${gx.toFixed(1)} ${gy.toFixed(1)})">${escXml(ch)}</text>`;
      })
      .join("");
    return `<g id="${node.id}" font-family="${escXml(style.fontFamily)}" font-size="${style.fontSize}" font-weight="${style.fontWeight}"${italicAttr} fill="${fillAttr}"${opAttr}>${glyphs}</g>`;
  }

  // Texto sobre curva o sello circular (<textPath>)
  if (node.textPathData) {
    const tpid = `tpath_${node.id}`;
    defs.push(`<path id="${tpid}" d="${node.textPathData}" fill="none"/>`);
    const offset = node.textPathStartOffset ?? "50%";
    const displayText = style.uppercase ? node.text.toUpperCase() : node.text;
    return `<text id="${node.id}" font-family="${escXml(style.fontFamily)}" font-size="${style.fontSize}" font-weight="${style.fontWeight}"${italicAttr} letter-spacing="${trackingPx}" fill="${fillAttr}"${tabular}${opAttr}${rotAttr}><textPath href="#${tpid}" startOffset="${offset}" text-anchor="middle">${escXml(displayText)}</textPath></text>`;
  }

  const lines =
    node.wrappedLines && node.wrappedLines.length > 0
      ? node.wrappedLines
      : [style.uppercase ? node.text.toUpperCase() : node.text];
  const anchor =
    style.align === "center" ? "middle" : style.align === "right" ? "end" : "start";
  const x =
    style.align === "center"
      ? rect.x + rect.w / 2
      : style.align === "right"
        ? rect.x + rect.w
        : rect.x;
  const lineStep = style.fontSize * style.lineHeight;
  const firstBaselineY = rect.y + style.fontSize * 0.88;

  const tspans = lines
    .map(
      (line, i) =>
        `<tspan x="${x.toFixed(1)}" y="${(firstBaselineY + i * lineStep).toFixed(1)}">${escXml(line)}</tspan>`
    )
    .join("");

  return `<text id="${node.id}" font-family="${escXml(style.fontFamily)}" font-size="${style.fontSize}" font-weight="${style.fontWeight}"${italicAttr} letter-spacing="${trackingPx}" fill="${fillAttr}" text-anchor="${anchor}"${tabular}${opAttr}${rotAttr}>${tspans}</text>`;
}

function renderLogo(node: LogoNode): string {
  if (node.svgInline) {
    return `<g id="${node.id}" transform="translate(${node.rect.x},${node.rect.y})">${node.svgInline}</g>`;
  }
  return `<image id="${node.id}" x="${node.rect.x}" y="${node.rect.y}" width="${node.rect.w}" height="${node.rect.h}" href="${escXml(node.src)}" preserveAspectRatio="xMinYMid meet"/>`;
}

/** Compila un SceneGraph completo en SVG puro de alta precisión. */
export function compileSceneToSvg(scene: SceneGraph): string {
  const { width, height, backgroundColor } = scene.artboard;
  const sorted = [...scene.nodes].sort((a, b) => a.zIndex - b.zIndex);

  const defs: string[] = [];
  const body: string[] = [];

  for (const node of sorted) {
    if (node.type === "shape") {
      if (node.gradient) {
        const gid = `grad_${node.id}`;
        defs.push(renderGradientDef(gid, node));
        body.push(renderShape(node, gid));
      } else {
        body.push(renderShape(node));
      }
    } else if (node.type === "text") {
      body.push(renderText(node, defs));
    } else if (node.type === "logo") {
      body.push(renderLogo(node));
    } else if (node.type === "image") {
      const par = node.fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
      const href =
        !node.src.startsWith("data:") && !node.src.startsWith("http") && existsSync(node.src)
          ? fileToDataUri(node.src)
          : node.src;
      let clipAttr = "";
      if (node.clipPathData) {
        const cid = `clip_${node.id}`;
        defs.push(`<clipPath id="${cid}"><path d="${node.clipPathData}"/></clipPath>`);
        clipAttr = ` clip-path="url(#${cid})"`;
      } else if (node.radius && node.radius > 0) {
        const cid = `clip_${node.id}`;
        defs.push(
          `<clipPath id="${cid}"><rect x="${node.rect.x}" y="${node.rect.y}" width="${node.rect.w}" height="${node.rect.h}" rx="${node.radius}"/></clipPath>`
        );
        clipAttr = ` clip-path="url(#${cid})"`;
      }
      const opAttr = node.opacity !== undefined ? ` opacity="${node.opacity}"` : "";
      let filterAttr = "";
      if (node.duotone) {
        const fid = `duotone_${node.id}`;
        const d = hexToRgb01(node.duotone.dark);
        const l = hexToRgb01(node.duotone.light);
        defs.push(`<filter id="${fid}" color-interpolation-filters="sRGB">
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer>
        <feFuncR type="table" tableValues="${d.r.toFixed(4)} ${l.r.toFixed(4)}"/>
        <feFuncG type="table" tableValues="${d.g.toFixed(4)} ${l.g.toFixed(4)}"/>
        <feFuncB type="table" tableValues="${d.b.toFixed(4)} ${l.b.toFixed(4)}"/>
      </feComponentTransfer>
    </filter>`);
        filterAttr = ` filter="url(#${fid})"`;
      }
      const icx = node.rect.x + node.rect.w * 0.5;
      const icy = node.rect.y + node.rect.h * 0.5;
      const rotAttr =
        node.rotationDeg && node.rotationDeg !== 0
          ? ` transform="rotate(${node.rotationDeg} ${icx.toFixed(1)} ${icy.toFixed(1)})"`
          : "";
      body.push(
        `<image id="${node.id}" x="${node.rect.x}" y="${node.rect.y}" width="${node.rect.w}" height="${node.rect.h}" href="${escXml(href)}" preserveAspectRatio="${par}"${clipAttr}${filterAttr}${opAttr}${rotAttr}/>`
      );
    }
  }

  const grainOpacity = scene.artboard.paperGrain ?? 0;
  const grainDef =
    grainOpacity > 0
      ? `<filter id="kroma_paper_grain" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>`
      : "";
  const grainOverlay =
    grainOpacity > 0
      ? `<rect x="0" y="0" width="${width}" height="${height}" filter="url(#kroma_paper_grain)" opacity="${grainOpacity}" pointer-events="none"/>`
      : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    ${grainDef}
    ${defs.join("\n    ")}
  </defs>
  <rect x="0" y="0" width="${width}" height="${height}" fill="${backgroundColor}"/>
  ${body.join("\n  ")}
  ${grainOverlay}
</svg>
`;
}

/**
 * Compila el SceneGraph a un SVG profesional por capas nombradas
 * listo para abrir y editar en Adobe Illustrator, Affinity Designer o Figma.
 */
export function compileSceneToLayeredSvg(scene: SceneGraph): string {
  const flatSvg = compileSceneToSvg(scene);
  const { width, height, backgroundColor } = scene.artboard;

  // Extraer <defs>...</defs> y el cuerpo ya compilado por nodo usando id="..."
  const defsMatch = flatSvg.match(/<defs>([\s\S]*?)<\/defs>/);
  const defsBlock = defsMatch?.[1]?.trim() ?? "";

  const layerBuckets: Record<string, string[]> = {
    "01_Background": [`<rect id="artboard_bg" x="0" y="0" width="${width}" height="${height}" fill="${backgroundColor}"/>`],
    "02_Photography": [],
    "03_Scrims_Overlays": [],
    "04_Shapes_Decorations": [],
    "05_Typography": [],
    "06_Pricing_BCV": [],
    "07_Brand_Logo": [],
  };

  const layerForNode = (node: SceneNode): string => {
    if (node.type === "logo" || node.role === "logo") return "07_Brand_Logo";
    if (node.type === "image" || node.role === "product_photo") return "02_Photography";
    if (node.role === "scrim") return "03_Scrims_Overlays";
    if (
      node.role === "price_primary" ||
      node.role === "price_secondary" ||
      node.role === "bcv_stamp"
    ) {
      return "06_Pricing_BCV";
    }
    if (node.type === "text") return "05_Typography";
    return "04_Shapes_Decorations";
  };

  // Compilar cada nodo individualmente en su capa semántica preservando el zIndex relativo
  const sorted = [...scene.nodes].sort((a, b) => a.zIndex - b.zIndex);
  for (const node of sorted) {
    // Extraer el elemento compilado para este node.id desde flatSvg
    const escapedId = node.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const selfClosingRe = new RegExp(`<[a-z]+[^>]*\\bid="${escapedId}"[^>]*/>`);
    const pairedRe = new RegExp(`<([a-z]+)[^>]*\\bid="${escapedId}"[^>]*>[\\s\\S]*?</\\1>`);
    const m = flatSvg.match(pairedRe) ?? flatSvg.match(selfClosingRe);
    if (m?.[0]) {
      layerBuckets[layerForNode(node)]!.push(m[0]);
    }
  }

  const layerXml = Object.entries(layerBuckets)
    .filter(([, items]) => items.length > 0)
    .map(
      ([layerId, items]) =>
        `  <g id="${layerId}" inkscape:groupmode="layer" inkscape:label="${layerId.replace(/^\d+_/, "")}">\n    ${items.join("\n    ")}\n  </g>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    ${defsBlock}
  </defs>
${layerXml}
</svg>
`;
}
