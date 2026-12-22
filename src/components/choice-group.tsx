"use client";

import { cn } from "@/lib/utils";

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

/**
 * Onboarding'de seçenekler kutucuktur: kısa ve açıklamasız olanlar yan yana küçük, diğerleri
 * tam genişlik. Ayarlar sayfasında (.settings-soft) bütün gruplar tek parça seçici görünür;
 * açıklama kutunun içinde değil, seçili olan için seçicinin altında yazar.
 */
function layout(options: ChoiceOption<string>[]) {
  const compact = options.every((o) => !o.description && o.label.length <= 15);
  return {
    compact,
    className: cn(
      compact ? "flex flex-wrap gap-2" : "grid max-w-3xl gap-2 sm:grid-cols-2",
      "in-[.settings-soft]:flex in-[.settings-soft]:w-fit in-[.settings-soft]:max-w-full in-[.settings-soft]:flex-wrap in-[.settings-soft]:gap-1 in-[.settings-soft]:rounded-xl in-[.settings-soft]:bg-muted in-[.settings-soft]:p-1",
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
        "in-[.settings-soft]:min-w-20 in-[.settings-soft]:items-center in-[.settings-soft]:justify-center in-[.settings-soft]:gap-1.5 in-[.settings-soft]:border-transparent in-[.settings-soft]:py-2",
        selected ? "in-[.settings-soft]:bg-card in-[.settings-soft]:shadow-sm" : "in-[.settings-soft]:bg-transparent in-[.settings-soft]:text-muted-foreground in-[.settings-soft]:hover:text-foreground",
      )}
    >
      {/* Görsel gösterge: radyo (daire) ya da onay kutusu (kare) */}
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-[18px] shrink-0 items-center justify-center border-2 transition-colors",
          role === "radio" ? "rounded-full" : "rounded-[5px]",
          // Seçicide radyo dairesi yok; çoklu seçimde yalnızca seçilenlerde küçük onay işareti var
          role === "radio" || !selected ? "in-[.settings-soft]:hidden" : "in-[.settings-soft]:mt-0 in-[.settings-soft]:size-4",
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
        {description && <span className={cn("mt-0.5 block text-xs in-[.settings-soft]:hidden", selected ? "text-accent-foreground/80" : "text-muted-foreground")}>{description}</span>}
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
  const description = options.find((o) => o.value === value)?.description;
  return (
    <>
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
      {description && <p className="hidden text-sm text-muted-foreground in-[.settings-soft]:block">{description}</p>}
    </>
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