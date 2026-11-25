"use client";

import { cn } from "@/lib/utils";

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

/** Seçenekler sola hizalı, yan yana; sığmazsa alt satıra iner. Tekli seçimde radyo, çoklu seçimde onay kutusu */
const ROW = "flex flex-wrap justify-start gap-x-6 gap-y-3";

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
      className="group flex max-w-sm items-start gap-2.5 rounded-md py-1 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {/* Görsel gösterge: radyo (daire) ya da onay kutusu (kare) */}
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-[18px] shrink-0 items-center justify-center border-2 transition-colors",
          role === "radio" ? "rounded-full" : "rounded-[5px]",
          selected ? "border-primary bg-primary" : "border-input bg-card group-hover:border-foreground/40",
        )}
      >
        {selected &&
          (role === "radio" ? (
            <span className="size-1.5 rounded-full bg-primary-foreground" />
          ) : (
            <svg viewBox="0 0 12 12" className="size-3 text-primary-foreground">
              <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ))}
      </span>
      <span>
        <span className={cn("text-sm", selected ? "font-medium" : "")}>{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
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
    <div role="radiogroup" className={ROW} data-columns={columns}>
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
    <div className={ROW} data-columns={columns}>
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