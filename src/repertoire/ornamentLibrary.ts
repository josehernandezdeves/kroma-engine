/**
 * Kroma Prisma Engine (v2.8–v2.9) — Studio Micro-Ornament & Vector Primitives Library
 * Biblioteca de ornamentos vectoriales deterministas inspirados en diseño editorial,
 * industrial, japonés, suizo, Art Deco, Art Nouveau, De Stijl y Streetwear.
 * Todos con role="decoration" y baja intrusión visual (0 colisiones con texto).
 */

import type { SceneNode } from "../contracts/scene.ts";

export type OrnamentKind =
  | "none"
  | "swiss_grid_lines"
  | "corner_crop_brackets"
  | "bauhaus_corner_blocks"
  | "art_deco_double_frame"
  | "art_nouveau_filigree"
  | "destijl_mondrian_bars"
  | "japanese_hanko_seal"
  | "tech_crosshairs"
  | "editorial_barcode"
  | "kinetic_stripes_top"
  | "halftone_corner_dots"
  | "streetwear_hazard_bar"
  | "botanical_diamond_rule"
  | "midcentury_starbursts"
  | "minimal_arch_outline"
  | "retro_sliced_sun"
  | "ticket_perforation_line";

export interface OrnamentParams {
  kind: OrnamentKind;
  width: number;
  height: number;
  accentColor: string;
  secondaryColor: string;
  inkColor: string;
  idPrefix: string;
}

/** Genera los nodos vectoriales decorativos correspondientes al movimiento elegido */
export function buildStudioOrnaments(p: OrnamentParams): SceneNode[] {
  const { kind, width, height, accentColor, secondaryColor, inkColor, idPrefix } = p;
  if (kind === "none") return [];

  const nodes: SceneNode[] = [];

  if (kind === "swiss_grid_lines") {
    const cols = 6;
    const step = width / cols;
    for (let i = 1; i < cols; i++) {
      nodes.push({
        id: `${idPrefix}_swgrid_${i}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "line",
        rect: { x: Math.round(i * step), y: 0, w: 1, h: height },
        fill: inkColor,
        opacity: 0.08,
      });
    }
    return nodes;
  }

  if (kind === "corner_crop_brackets") {
    const m = 34;
    const len = 38;
    const d = [
      `M ${m} ${m + len} L ${m} ${m} L ${m + len} ${m}`,
      `M ${width - m - len} ${m} L ${width - m} ${m} L ${width - m} ${m + len}`,
      `M ${m} ${height - m - len} L ${m} ${height - m} L ${m + len} ${height - m}`,
      `M ${width - m - len} ${height - m} L ${width - m} ${height - m} L ${width - m} ${height - m - len}`,
    ].join(" ");
    nodes.push({
      id: `${idPrefix}_brackets`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "path",
      pathData: d,
      stroke: accentColor,
      strokeWidth: 2,
      opacity: 0.65,
      rect: { x: 0, y: 0, w: width, h: height },
    });
    return nodes;
  }

  if (kind === "bauhaus_corner_blocks") {
    nodes.push(
      {
        id: `${idPrefix}_bh_bar`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: 0, y: 0, w: 22, h: height },
        fill: accentColor,
      },
      {
        id: `${idPrefix}_bh_sq`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: width - 48, y: 0, w: 48, h: 48 },
        fill: secondaryColor,
      }
    );
    return nodes;
  }

  if (kind === "art_deco_double_frame") {
    nodes.push(
      {
        id: `${idPrefix}_ad_f1`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: 28, y: 28, w: width - 56, h: height - 56 },
        stroke: accentColor,
        strokeWidth: 1.8,
        opacity: 0.72,
      },
      {
        id: `${idPrefix}_ad_f2`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: 38, y: 38, w: width - 76, h: height - 76 },
        stroke: accentColor,
        strokeWidth: 0.8,
        opacity: 0.45,
      }
    );
    return nodes;
  }

  if (kind === "art_nouveau_filigree") {
    const m = 34;
    nodes.push({
      id: `${idPrefix}_an_frame`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: m, y: m, w: width - m * 2, h: height - m * 2 },
      stroke: accentColor,
      strokeWidth: 1.6,
      radius: 42,
      opacity: 0.55,
    });
    return nodes;
  }

  if (kind === "destijl_mondrian_bars") {
    nodes.push(
      {
        id: `${idPrefix}_ds_top`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: 0, y: 0, w: width, h: 16 },
        fill: inkColor,
      },
      {
        id: `${idPrefix}_ds_left`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: 0, y: 0, w: 18, h: Math.round(height * 0.42) },
        fill: accentColor,
      },
      {
        id: `${idPrefix}_ds_right`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: width - 18, y: Math.round(height * 0.58), w: 18, h: Math.round(height * 0.42) },
        fill: secondaryColor,
      }
    );
    return nodes;
  }

  if (kind === "japanese_hanko_seal") {
    // Sello rojo/acento cuadrado tradicional japonés en esquina superior derecha
    const sx = width - 102;
    const sy = 56;
    nodes.push(
      {
        id: `${idPrefix}_hanko_box`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 3,
        shape: "rect",
        rect: { x: sx, y: sy, w: 46, h: 46 },
        stroke: accentColor,
        strokeWidth: 2.4,
        radius: 5,
        opacity: 0.85,
      },
      {
        id: `${idPrefix}_hanko_dot`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 3,
        shape: "circle",
        rect: { x: sx + 15, y: sy + 15, w: 16, h: 16 },
        fill: accentColor,
        opacity: 0.85,
      }
    );
    return nodes;
  }

  if (kind === "tech_crosshairs") {
    const pts = [
      [44, 44],
      [width - 44, 44],
      [44, height - 44],
      [width - 44, height - 44],
    ];
    const segs = pts.map(
      ([cx, cy]) =>
        `M ${cx! - 10} ${cy} L ${cx! + 10} ${cy} M ${cx} ${cy! - 10} L ${cx} ${cy! + 10}`
    );
    nodes.push({
      id: `${idPrefix}_xhairs`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "path",
      pathData: segs.join(" "),
      stroke: accentColor,
      strokeWidth: 1.5,
      opacity: 0.65,
      rect: { x: 0, y: 0, w: width, h: height },
    });
    return nodes;
  }

  if (kind === "editorial_barcode") {
    // Código de barras decorativo minimalista en esquina inferior
    const widths = [3, 1.5, 4, 2, 1.5, 3.5, 2, 1.5, 4.5, 2, 3, 1.5, 2.5, 4, 1.5];
    let bx = width - 165;
    const by = 42;
    for (let i = 0; i < widths.length; i++) {
      const bw = widths[i]!;
      nodes.push({
        id: `${idPrefix}_bc_${i}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 3,
        shape: "rect",
        rect: { x: Math.round(bx), y: by, w: bw, h: 24 },
        fill: inkColor,
        opacity: 0.35,
      });
      bx += bw + 3.5;
    }
    return nodes;
  }

  if (kind === "kinetic_stripes_top") {
    // Barras cinéticas estilo Carlos Cruz-Diez en banda superior
    const stripeCount = 24;
    const sw = Math.ceil(width / stripeCount);
    const palette = [accentColor, secondaryColor, inkColor];
    for (let i = 0; i < stripeCount; i++) {
      nodes.push({
        id: `${idPrefix}_kin_${i}`,
        type: "shape",
        role: "decoration",
        priority: 1,
        zIndex: 2,
        shape: "rect",
        rect: { x: i * sw, y: 0, w: sw, h: 18 },
        fill: palette[i % palette.length]!,
      });
    }
    return nodes;
  }

  if (kind === "halftone_corner_dots") {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const rad = Math.max(2, 6 - (r + c) * 0.7);
        nodes.push({
          id: `${idPrefix}_ht_${r}_${c}`,
          type: "shape",
          role: "decoration",
          priority: 1,
          zIndex: 2,
          shape: "circle",
          rect: { x: width - 120 + c * 20, y: 24 + r * 20, w: rad * 2, h: rad * 2 },
          fill: accentColor,
          opacity: 0.28,
        });
      }
    }
    return nodes;
  }

  if (kind === "streetwear_hazard_bar") {
    nodes.push({
      id: `${idPrefix}_sw_top`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: 0, y: 0, w: width, h: 12 },
      fill: accentColor,
    });
    nodes.push({
      id: `${idPrefix}_sw_bot`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 2,
      shape: "rect",
      rect: { x: 0, y: height - 12, w: width, h: 12 },
      fill: accentColor,
    });
    return nodes;
  }

  if (kind === "botanical_diamond_rule") {
    const cx = Math.round(width / 2);
    const y = 36;
    nodes.push({
      id: `${idPrefix}_diamond`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "path",
      pathData: `M ${cx} ${y - 9} L ${cx + 9} ${y} L ${cx} ${y + 9} L ${cx - 9} ${y} Z`,
      fill: accentColor,
      opacity: 0.85,
      rect: { x: cx - 10, y: y - 10, w: 20, h: 20 },
    });
    return nodes;
  }

  if (kind === "midcentury_starbursts") {
    const cx = width - 78;
    const cy = 78;
    const rays = 12;
    const pts: string[] = [];
    for (let i = 0; i < rays * 2; i++) {
      const ang = (i * Math.PI) / rays;
      const rad = i % 2 === 0 ? 28 : 10;
      pts.push(`${i === 0 ? "M" : "L"} ${(cx + Math.cos(ang) * rad).toFixed(1)} ${(cy + Math.sin(ang) * rad).toFixed(1)}`);
    }
    pts.push("Z");
    nodes.push({
      id: `${idPrefix}_starburst`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "path",
      pathData: pts.join(" "),
      fill: accentColor,
      opacity: 0.72,
      rect: { x: cx - 30, y: cy - 30, w: 60, h: 60 },
    });
    return nodes;
  }

  if (kind === "ticket_perforation_line") {
    nodes.push({
      id: `${idPrefix}_perf`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "line",
      rect: { x: 40, y: height - 118, w: width - 80, h: 2 },
      stroke: inkColor,
      strokeWidth: 2,
      strokeDasharray: "10 10",
      opacity: 0.3,
    });
    return nodes;
  }

  // Fallback minimal frame
  nodes.push({
    id: `${idPrefix}_min_frame`,
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "rect",
    rect: { x: 30, y: 30, w: width - 60, h: height - 60 },
    stroke: inkColor,
    strokeWidth: 1,
    opacity: 0.18,
  });
  return nodes;
}
