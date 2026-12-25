import type { Metadata } from "next";
import Link from "next/link";
import { FOOD_IMAGES } from "@/components/food-thumb";
import { TextWithEmail } from "@/components/text-with-email";
import { tr } from "@/i18n/tr";

export const metadata: Metadata = {
  title: tr.about.title,
  description: tr.meta.aboutDescription,
  alternates: { canonical: "/about" },
};

const t = tr.about;

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <header className="space-y-2">
        <Link href="/" className="text-sm text-muted-foreground underline">
          {tr.privacy.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p>{t.intro}</p>
      </header>
      <p role="note" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
        {tr.common.disclaimerBand}
      </p>
      {t.sections.map((section) => (
        <section key={section.title} className="space-y-2">
          <h2 className="font-semibold">{section.title}</h2>
          {section.body.map((p) => (
            <p key={p} className="text-sm">
              <TextWithEmail text={p} />
            </p>
          ))}
        </section>
      ))}
      <section className="space-y-2">
        <h2 className="font-semibold">{t.photoCredits}</h2>
        <p className="text-sm">{t.photoCreditsIntro}</p>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {Object.entries(FOOD_IMAGES).map(([key, img]) => (
            <li key={key}>
              <a href={img.page} target="_blank" rel="noopener noreferrer" className="underline">
                {img.title ?? img.file.replace(/_/g, " ")}
              </a>{" "}
              ·{" "}
              {img.artistUrl ? (
                <a href={img.artistUrl} target="_blank" rel="noopener noreferrer" className="underline">
                  {img.artist}
                </a>
              ) : (
                img.artist
              )}{" "}
              · {img.source === "Unsplash" ? "Unsplash" : img.license}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
