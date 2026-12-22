"use client";

import { cn } from "@/lib/utils";

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

/**
 * Seçenekler kutucuk olarak gösterilir. Kısa ve açıklamasız seçenekler (gün sayısı, cinsiyet...)
 * yan yana küçük kutucuklar; diğerleri alt alta (geniş ekranda iki sütun) tam genişlik kutucuklar.
 * Tekli seçimde radyo, çoklu seçimde onay kutusu.
 */
function layout(options: ChoiceOption<string>[]) {
  const compact = options.every((o) => !o.description && o.label.length <= 15);
  return {
    compact,
    className: compact
      ? "flex flex-wrap gap-2 in-[.settings-soft]:w-fit in-[.settings-soft]:gap-1 in-[.settings-soft]:rounded-xl in-[.settings-soft]:bg-muted in-[.settings-soft]:p-1"
      : cn(
          "grid max-w-3xl gap-2 sm:grid-cols-2 in-[.settings-soft]:max-w-none in-[.settings-soft]:2xl:grid-cols-3",
          options.length === 3 && "in-[.settings-soft]:xl:grid-cols-3",
        ),
  };
}

function OptionButton({
  selected,
  label,
  description,
  role,
  compact,
  onClick,
}: {
  selected: boolean;
  label: string;
  description?: string;
  role: "radio" | "checkbox";
  compact: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "group flex items-start gap-2.5 rounded-lg border text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        compact ? "min-w-20 px-3.5 py-2" : "px-3.5 py-3",
        selected ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:border-foreground/30",
        "in-[.settings-soft]:rounded-xl",
        // Ayarlar sayfasında kısa seçenekler tek parça bir seçici gibi görünür
        compact && "in-[.settings-soft]:items-center in-[.settings-soft]:justify-center in-[.settings-soft]:rounded-lg in-[.settings-soft]:border-transparent",
        compact && (selected ? "in-[.settings-soft]:bg-card in-[.settings-soft]:shadow-sm" : "in-[.settings-soft]:bg-transparent in-[.settings-soft]:text-muted-foreground in-[.settings-soft]:hover:text-foreground"),
      )}
    >
      {/* Görsel gösterge: radyo (daire) ya da onay kutusu (kare) */}
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-[18px] shrink-0 items-center justify-center border-2 transition-colors",
          role === "radio" ? "rounded-full" : "rounded-[5px]",
          compact && role === "radio" && "in-[.settings-soft]:hidden",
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
        {description && <span className={cn("mt-0.5 block text-xs", selected ? "text-accent-foreground/80" : "text-muted-foreground")}>{description}</span>}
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
    <div role="radiogroup" className={layout(options).className} data-columns={columns}>
      {options.map((o) => (
        <OptionButton
          key={o.value}
          role="radio"
          compact={layout(options).compact}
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
    <div className={layout(options).className} data-columns={columns}>
      {options.map((o) => (
        <OptionButton
          key={o.value}
          role="checkbox"
          compact={layout(options).compact}
          selected={value.includes(o.value)}
          label={o.label}
          description={o.description}
          onClick={() => toggle(o.value)}
        />
      ))}
    </div>
  );
}