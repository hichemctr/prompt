"use client";

import type { ReactNode } from "react";

export interface Option<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface SegmentedProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

/** Sélecteur à onglets (ex. Express / Guidé). */
export function Segmented<T extends string>({ options, value, onChange, label, className = "" }: SegmentedProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`relative grid rounded-2xl border border-white/10 bg-black/35 p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-all duration-300 ${
              active
                ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-lg shadow-black/30"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            {option.icon}
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface ChipGroupProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  wrap?: boolean;
}

/** Groupe de puces à sélection unique, défilable horizontalement si besoin. */
export function ChipGroup<T extends string>({ options, value, onChange, label, wrap = true }: ChipGroupProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex gap-2 ${wrap ? "flex-wrap" : "no-scrollbar -mx-4 overflow-x-auto px-4 pb-1"}`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="chip"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}
