import type { ReactNode } from "react";

/** A labelled form field with a required star, an inline error and an optional hint (e.g. 0/100). */
export function Field({ label, error, hint, optional, className = "", children }: { label: string; error: boolean | string; hint?: string; optional?: boolean; className?: string; children: ReactNode }) {
  return (
    <label className={`block text-xs font-medium text-gray-500 dark:text-neutral-400 ${className}`}>
      {label} {!optional && <span className="text-rose-500">*</span>}
      <div className={`mt-1 rounded-lg ${error ? "ring-1 ring-rose-400" : ""}`}>{children}</div>
      <span className="flex justify-between gap-2">
        <span className="mt-1 block text-[11px] font-normal text-rose-600">{error ? (typeof error === "string" ? error : "Required") : ""}</span>
        {hint && <span className="mt-1 block text-[11px] font-normal text-gray-400">{hint}</span>}
      </span>
    </label>
  );
}
