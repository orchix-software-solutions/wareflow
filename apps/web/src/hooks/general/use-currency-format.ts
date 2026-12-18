import { useMemo } from "react";
import { useGeneralSettings } from "./use-general-settings";

export interface CurrencyFormat {
  symbol: string;
  position: "before" | "after";
  decimalPlaces: number;
  placeholder: string;
  step: string;
  format: (value: number) => string;
}

/** Currency display settings (symbol, position, decimal precision) from General Settings. */
export function useCurrencyFormat(): CurrencyFormat {
  const { data: settings } = useGeneralSettings();

  return useMemo(() => {
    const decimalPlaces = Number(settings?.decimalPlaces ?? 2) || 0;
    const position = settings?.currencyPosition === "after" ? "after" : "before";
    const symbol = settings?.currencySymbol || "$";

    return {
      symbol,
      position,
      decimalPlaces,
      placeholder: decimalPlaces > 0 ? `0.${"0".repeat(decimalPlaces)}` : "0",
      step: decimalPlaces > 0 ? `0.${"0".repeat(decimalPlaces - 1)}1` : "1",
      format: (value: number) => {
        const amount = value.toLocaleString(undefined, {
          minimumFractionDigits: decimalPlaces,
          maximumFractionDigits: decimalPlaces,
        });
        return position === "after" ? `${amount}${symbol}` : `${symbol}${amount}`;
      },
    };
  }, [settings]);
}
