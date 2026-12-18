"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import type { SwitchProps } from "./types";

export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
  id: propId,
  className,
}: SwitchProps) {
  const autoId = useId();
  const id = propId ?? autoId;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label
        htmlFor={id}
        className="flex items-center gap-2.5"
        style={{ cursor: disabled ? "not-allowed" : "pointer" }}
      >
        <button
          type="button"
          id={id}
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => !disabled && onChange(!checked)}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/25 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            checked ? "bg-brand-600" : "bg-slate-300",
          )}
        >
          <span
            className={cn(
              "inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200",
              checked ? "translate-x-[22px]" : "translate-x-[2px]",
            )}
          />
        </button>
        {label && (
          <span className="select-none text-[13px] font-medium text-slate-700">{label}</span>
        )}
      </label>
      {hint && <span className="text-[12px] text-slate-500">{hint}</span>}
    </div>
  );
}
