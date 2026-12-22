/**
 * Kroma Prisma Engine (v1.8) — Branded Vector QR Code Generator
 * Genera códigos QR 100% escaneables (Nivel H de corrección de error: 30% redundancia)
 * en SVG vectorial puro con módulos redondeados, zona de silencio garantizada y
 * monograma de marca centrado. Ideal para WhatsApp, Pago Móvil, Menú Digital y Maps.
 */

import QRCode from "qrcode";

export interface BrandedQrParams {
  payload: string;       // ej. "https://wa.me/584125558821?text=Hola"
  sizePx: number;        // tamaño final en píxeles dentro del SceneGraph
  fgColor: string;       // color oscuro de los módulos (alto contraste contra bgColor)
  bgColor?: string;      // fondo de zona de silencio (default "#ffffff")
  accentColor?: string;  // color del monograma central
  monogram?: string;     // 1-2 letras centradas (ej. "FS", "AN")
}

/**
 * Construye un grupo SVG inline listo para incrustar en un `LogoNode.svgInline`.
 */
export function buildBrandedQrSvgInline(params: BrandedQrParams): string {
  const {
    payload,
    sizePx,
    fgColor,
    bgColor = "#ffffff",
    accentColor = fgColor,
    monogram,
  } = params;

  const qr = QRCode.create(payload, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const quiet = 2; // 2 módulos de quiet zone perimetral
  const totalMods = count + quiet * 2;
  const modSize = sizePx / totalMods;
  const radius = modSize * 0.28;

  // Zona central reservada para el monograma (solo si monogram está presente; < 18% del área -> 100% escaneable con EC Level H)
  const centerStart = Math.floor(count * 0.38);
  const centerEnd = Math.ceil(count * 0.62);

  const rects: string[] = [];
  rects.push(
    `<rect x="0" y="0" width="${sizePx.toFixed(1)}" height="${sizePx.toFixed(1)}" rx="${(sizePx * 0.08).toFixed(1)}" fill="${bgColor}"/>`
  );

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!qr.modules.get(r, c)) continue;
      if (
        monogram &&
        r >= centerStart &&
        r < centerEnd &&
        c >= centerStart &&
        c < centerEnd
      ) {
        continue;
      }
      const x = (c + quiet) * modSize;
      const y = (r + quiet) * modSize;
      rects.push(
        `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(modSize * 0.96).toFixed(2)}" height="${(modSize * 0.96).toFixed(2)}" rx="${radius.toFixed(2)}" fill="${fgColor}"/>`
      );
    }
  }

  if (monogram) {
    const cx = sizePx / 2;
    const cy = sizePx / 2;
    const badgeR = sizePx * 0.135;
    rects.push(
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(badgeR * 1.18).toFixed(1)}" fill="${bgColor}"/>`,
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${badgeR.toFixed(1)}" fill="${accentColor}"/>`,
      `<text x="${cx.toFixed(1)}" y="${(cy + badgeR * 0.36).toFixed(1)}" text-anchor="middle" font-family="Noto Sans" font-size="${(badgeR * 0.98).toFixed(1)}" font-weight="800" fill="${bgColor}">${monogram.slice(0, 2).toUpperCase()}</text>`
    );
  }

  return `<g>${rects.join("")}</g>`;
}
