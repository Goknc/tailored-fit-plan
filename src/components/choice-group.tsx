"use client";

import { cn } from "@/lib/utils";

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

const gridCols = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" } as const;

function OptionButton({
  selected,
  label,
  description,
  role,
  onClick,
}: {
  selected: boolean;
  label: string;
  description?: string;
  role: "radio" | "checkbox";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "w-full rounded-lg border px-4 py-3 text-left transition-colors",
        selected ? "border-primary bg-primary/10" : "border-border hover:bg-muted",
      )}
    >
      <span className="font-medium">{label}</span>
      {description && (
        <span className="block text-sm text-muted-foreground">{description}</span>
      )}
    </button>
  );
}

export function SingleChoice<T extends string>({
  options,
  value,
  onChange,
  columns = 1,
}: {
  options: ChoiceOption<T>[];
  value?: T;
  onChange: (value: T) => void;
  columns?: 1 | 2 | 3;
}) {
  return (
    <div role="radiogroup" className={cn("grid gap-2", gridCols[columns])}>
      {options.map((o) => (
        <OptionButton
          key={o.value}
          role="radio"
          selected={o.value === value}
          label={o.label}
          description={o.description}
          onClick={() => onChange(o.value)}
        />
      ))}
    </div>
  );
}

export function MultiChoice<T extends string>({
  options,
  value,
  onChange,
  columns = 1,
}: {
  options: ChoiceOption<T>[];
  value: T[];
  onChange: (value: T[]) => void;
  columns?: 1 | 2 | 3;
}) {
  const toggle = (v: T) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <div className={cn("grid gap-2", gridCols[columns])}>
      {options.map((o) => (
        <OptionButton
          key={o.value}
          role="checkbox"
          selected={value.includes(o.value)}
          label={o.label}
          description={o.description}
          onClick={() => toggle(o.value)}
        />
      ))}
    </div>
  );
}