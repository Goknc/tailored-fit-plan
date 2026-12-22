import type { ReactNode } from "react";

/** Ayarlar sayfasındaki bölüm kartı; id, soldaki menünün bağlantısıdır */
export function SettingsSection({ id, title, hint, children }: { id: string; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 rounded-2xl border bg-card p-5 sm:p-7 lg:scroll-mt-8">
      <div className="mb-6">
        <h2 id={`${id}-title`} className="text-lg font-semibold tracking-tight">
          {title}
        </h2>
        {hint && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
