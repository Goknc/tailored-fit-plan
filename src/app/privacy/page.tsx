import type { Metadata } from "next";
import Link from "next/link";
import { CONSENT_VERSION } from "@/domain/consent";
import { tr } from "@/i18n/tr";

export const metadata: Metadata = {
  title: tr.meta.privacyTitle,
  description: tr.meta.privacyDescription,
  alternates: { canonical: "/privacy" },
};

const t = tr.privacy;

/** Herkese açık aydınlatma metni; onay ekranlarından bağlantı verilir */
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <header className="space-y-2">
        <Link href="/" className="text-sm text-muted-foreground underline">
          {t.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-xs text-muted-foreground">{t.updated(CONSENT_VERSION)}</p>
        <p role="note" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
          {t.draftNote}
        </p>
      </header>
      {t.sections.map((section) => (
        <section key={section.title} className="space-y-2">
          <h2 className="font-semibold">{section.title}</h2>
          {section.body.map((p) => (
            <p key={p} className="text-sm">
              {p}
            </p>
          ))}
        </section>
      ))}
    </main>
  );
}
