/**
 * Kroma Render Core (KRC) — Dual Pricing & BCV Rate Engine ($ / Bs.)
 * Cálculo exacto, redondeo comercial determinista y formato tabular venezolano.
 */

import type { MenuItemData } from "../contracts/scene.ts";

export type RoundingStrategy =
  | "exact_2dec"
  | "integer"
  | "multiple_of_5"
  | "multiple_of_10";

export interface FormattedPrice {
  usdRaw: number;
  bsRaw: number;
  usdText: string;
  bsText: string;
  compactText: string;
}

export function applyCommercialRounding(
  value: number,
  strategy: RoundingStrategy
): number {
  switch (strategy) {
    case "integer":
      return Math.round(value);
    case "multiple_of_5":
      return Math.ceil(value / 5) * 5;
    case "multiple_of_10":
      return Math.ceil(value / 10) * 10;
    case "exact_2dec":
    default:
      return Math.round(value * 100) / 100;
  }
}

function formatVeNumber(value: number, decimals: number): string {
  const fixed = value.toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  const withDots = (intPart ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decimals > 0 ? `${withDots},${decPart ?? "00"}` : withDots;
}

export function formatDualPrice(
  priceUsd: number,
  bcvRate: number,
  rounding: RoundingStrategy = "exact_2dec"
): FormattedPrice {
  const bsRaw = applyCommercialRounding(priceUsd * bcvRate, rounding);
  const decimalsBs = rounding === "exact_2dec" ? 2 : 0;
  const usdDecimals = Number.isInteger(priceUsd) ? 0 : 2;
  const usdText = `$${formatVeNumber(priceUsd, usdDecimals)}`;
  const bsText = `Bs. ${formatVeNumber(bsRaw, decimalsBs)}`;
  return {
    usdRaw: priceUsd,
    bsRaw,
    usdText,
    bsText,
    compactText: `${usdText} · ${bsText}`,
  };
}

export function formatMenuItemsBcv(
  items: MenuItemData[],
  bcvRate: number,
  rounding: RoundingStrategy = "exact_2dec"
): Array<MenuItemData & { formatted: FormattedPrice }> {
  return items.map((item) => {
    const formatted = formatDualPrice(item.priceUsd, bcvRate, rounding);
    return {
      ...item,
      priceBs: formatted.bsRaw,
      formatted,
    };
  });
}

export function buildBcvStamp(bcvRate: number, dateStr?: string): string {
  const date =
    dateStr ??
    new Date().toLocaleDateString("es-VE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  return `Tasa BCV: ${formatVeNumber(bcvRate, 2)} Bs./$ · ${date}`;
}
