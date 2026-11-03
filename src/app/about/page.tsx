import Link from "next/link";
import { tr } from "@/i18n/tr";

const t = tr.about;

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <header className="space-y-2">
        <Link href="/" className="text-sm text-neutral-600 underline">
          {tr.privacy.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p>{t.intro}</p>
      </header>
      <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        {tr.common.disclaimerBand}
      </p>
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
