"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface WizardStepperProps {
  steps: string[];
  /** Zero-based index of the active step. */
  current: number;
}

/** Horizontal, labeled step indicator: completed steps show a check, the current step is highlighted. */
export function WizardStepper({ steps, current }: WizardStepperProps) {
  return (
    <ol className="flex w-full items-center">
      {steps.map((label, index) => {
        const isComplete = index < current;
        const isCurrent = index === current;
        const isLast = index === steps.length - 1;

        return (
          <li key={label} className={cn("flex items-center", !isLast && "flex-1")}>
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[13px] font-semibold transition-colors",
                  isComplete && "border-brand-600 bg-brand-600 text-white",
                  isCurrent && "border-brand-600 bg-brand-50 text-brand-600",
                  !isComplete && !isCurrent && "border-slate-200 bg-white text-slate-400",
                )}
              >
                {isComplete ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={cn(
                  "hidden whitespace-nowrap text-[13px] font-medium sm:inline",
                  isCurrent ? "text-slate-900" : isComplete ? "text-slate-700" : "text-slate-400",
                )}
              >
                {label}
              </span>
            </div>
            {!isLast && (
              <div
                className={cn(
                  "mx-3 h-[2px] flex-1 rounded-full transition-colors",
                  isComplete ? "bg-brand-600" : "bg-slate-200",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
