/**
 * Kroma Prisma Engine (v2.4) — LatAm Multi-Currency & Commercial Formatting Engine
 * Soporta Venezuela (VES/BCV), USD, EUR, Colombia (COP), México (MXN),
 * Argentina (ARS), Chile (CLP), Perú (PEN), República Dominicana (DOP) y Brasil (BRL).
 */

export type CurrencyCode =
  | "VES"
  | "USD"
  | "EUR"
  | "COP"
  | "MXN"
  | "ARS"
  | "CLP"
  | "PEN"
  | "DOP"
  | "BRL";

export interface CurrencyRule {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  decimals: number;
  label: string;
}

export const LATAM_CURRENCIES: Record<CurrencyCode, CurrencyRule> = {
  USD: { code: "USD", symbol: "$", locale: "es-VE", decimals: 2, label: "USD" },
  EUR: { code: "EUR", symbol: "€", locale: "es-ES", decimals: 2, label: "EUR" },
  VES: { code: "VES", symbol: "Bs.", locale: "es-VE", decimals: 2, label: "Bs. BCV" },
  COP: { code: "COP", symbol: "COP $", locale: "es-CO", decimals: 0, label: "COP" },
  MXN: { code: "MXN", symbol: "MX$", locale: "es-MX", decimals: 2, label: "MXN" },
  ARS: { code: "ARS", symbol: "AR$", locale: "es-AR", decimals: 0, label: "ARS" },
  CLP: { code: "CLP", symbol: "CLP $", locale: "es-CL", decimals: 0, label: "CLP" },
  PEN: { code: "PEN", symbol: "S/", locale: "es-PE", decimals: 2, label: "PEN" },
  DOP: { code: "DOP", symbol: "RD$", locale: "es-DO", decimals: 2, label: "DOP" },
  BRL: { code: "BRL", symbol: "R$", locale: "pt-BR", decimals: 2, label: "BRL" },
};

export interface MultiCurrencyPrice {
  primaryText: string;
  secondaryText?: string;
  rateStamp?: string;
}

export function formatCurrencyAmount(amount: number, code: CurrencyCode): string {
  const rule = LATAM_CURRENCIES[code];
  const isWhole = rule.decimals === 0 || Math.abs(amount - Math.round(amount)) < 0.005;
  const formatted = amount.toLocaleString(rule.locale, {
    minimumFractionDigits: rule.decimals === 0 ? 0 : isWhole && (code === "USD" || code === "EUR") ? 0 : rule.decimals,
    maximumFractionDigits: rule.decimals,
  });
  return `${rule.symbol}${code === "VES" || code === "COP" || code === "CLP" ? " " : ""}${formatted}`;
}

/**
 * Formatea precios en modo simple o dual para cualquier país de LatAm.
 */
export function formatLatamPrice(params: {
  amountBase: number;
  baseCurrency: CurrencyCode;
  localCurrency?: CurrencyCode;
  exchangeRate?: number;
  rateDate?: string;
}): MultiCurrencyPrice {
  const primaryText = formatCurrencyAmount(params.amountBase, params.baseCurrency);
  if (!params.localCurrency || !params.exchangeRate || params.localCurrency === params.baseCurrency) {
    return { primaryText };
  }
  const localVal = params.amountBase * params.exchangeRate;
  const secondaryText = formatCurrencyAmount(localVal, params.localCurrency);
  const localRule = LATAM_CURRENCIES[params.localCurrency];
  const rateStr = params.exchangeRate.toLocaleString(localRule.locale, {
    minimumFractionDigits: localRule.decimals === 0 ? 0 : 2,
    maximumFractionDigits: localRule.decimals === 0 ? 0 : 2,
  });
  const rateStamp =
    params.localCurrency === "VES"
      ? `Tasa BCV: ${rateStr} Bs./$${params.rateDate ? ` · ${params.rateDate}` : ""}`
      : `Ref: 1 ${params.baseCurrency} = ${rateStr} ${params.localCurrency}${params.rateDate ? ` · ${params.rateDate}` : ""}`;

  return { primaryText, secondaryText, rateStamp };
}
