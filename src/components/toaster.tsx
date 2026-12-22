"use client";

import { useEffect, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning";
type ToastDetail = { message: string; tone: Tone };

const EVENT = "app-toast";
const DURATION_MS: Record<Tone, number> = { success: 3500, warning: 7000 };

/** Ekranın üstünde kısa süre görünen küçük bildirim; uygulama düzenindeki Toaster gösterir */
export function toast(message: string, tone: Tone = "success") {
  window.dispatchEvent(new CustomEvent<ToastDetail>(EVENT, { detail: { message, tone } }));
}

export function Toaster() {
  const [current, setCurrent] = useState<(ToastDetail & { id: number }) | null>(null);

  useEffect(() => {
    let id = 0;
    const show = (event: Event) => setCurrent({ ...(event as CustomEvent<ToastDetail>).detail, id: ++id });
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), DURATION_MS[current.tone]);
    return () => clearTimeout(timer);
  }, [current]);

  const Icon = current?.tone === "warning" ? TriangleAlert : Check;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      {current && (
        <div
          key={current.id}
          className="flex max-w-sm items-center gap-2.5 rounded-2xl border bg-card py-2.5 pr-4 pl-2.5 text-sm font-medium text-card-foreground shadow-xl motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:slide-in-from-top-4"
        >
          <span
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full",
              current.tone === "warning" ? "bg-tone-amber-soft text-tone-amber-text" : "bg-tone-green-soft text-tone-green-text",
            )}
          >
            <Icon className="size-4" aria-hidden />
          </span>
          {current.message}
        </div>
      )}
    </div>
  );
}
