"use client";

import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Düğmeye basınca açılan detay penceresi (native <dialog>).
 * İçerik sunucuda üretilip children olarak verilir; pencere dışına tıklayınca kapanır.
 */
export function DetailDialog({
  id,
  trigger,
  title,
  closeLabel,
  triggerClassName,
  size = "default",
  footer,
  children,
}: {
  id: string;
  trigger: ReactNode;
  title: string;
  closeLabel: string;
  triggerClassName?: string;
  /** Pencere genişliği (varsayılan max-w-xl) */
  size?: "default" | "wide";
  footer?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={triggerClassName ?? cn(buttonVariants({ variant: "outline" }), "w-full")}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className={cn(
          "m-auto w-[calc(100%-2rem)] rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm",
          size === "wide" ? "max-w-6xl" : "max-w-xl",
        )}
      >
        <div className="max-h-[85svh] overflow-y-auto p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <h2 id={`${id}-title`} className="font-hero text-xl font-semibold">
              {title}
            </h2>
            <Button type="button" variant="outline" size="icon" aria-label={closeLabel} onClick={() => ref.current?.close()}>
              <X />
            </Button>
          </div>
          {children}
          {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
        </div>
      </dialog>
    </>
  );
}
