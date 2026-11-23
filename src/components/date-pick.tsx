"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { tr } from "@/i18n/tr";

/**
 * Günün adına tıklayınca tarayıcının takvimi açılır; seçilen güne gidilir.
 * Seçilebilir aralık kayıt yapılabilen günlerdir (min … bugün).
 */
export function DatePick({
  basePath,
  date,
  today,
  min,
  label,
}: {
  basePath: string;
  date: string;
  today: string;
  min: string;
  label: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <span className="relative">
      <button
        type="button"
        aria-label={`${label} · ${tr.log.pickDate}`}
        onClick={() => {
          const input = inputRef.current;
          if (!input) return;
          // showPicker desteklenmiyorsa girişe odaklanmak takvimi açar
          if (typeof input.showPicker === "function") input.showPicker();
          else input.focus();
        }}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-lg font-extrabold tracking-tight transition-colors hover:bg-riso-yellow"
      >
        <CalendarDays className="size-4 text-riso-pink" aria-hidden />
        {label}
      </button>
      <input
        ref={inputRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={date}
        min={min}
        max={today}
        onChange={(e) => {
          const next = e.target.value;
          if (!next || next < min || next > today) return;
          router.push(next === today ? basePath : `${basePath}?date=${next}`);
        }}
        className="pointer-events-none absolute bottom-0 left-1/2 size-px opacity-0"
      />
    </span>
  );
}
