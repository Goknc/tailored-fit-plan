import Link from "next/link";
import { tr } from "@/i18n/tr";

const t = tr.landing;

const explore = [
  { href: "#nasil-calisir", label: t.nav.how },
  { href: "#beslenme", label: t.nav.nutrition },
  { href: "#antrenman", label: t.nav.training },
  { href: "#takip", label: t.nav.tracking },
];

/** Ana sayfaya özel açık (kobalt paletli) footer (diğer sayfalarda SiteFooter kullanılır) */
export function LandingFooter() {
  return (
    <footer className="border-t border-[#d2d5de] bg-white text-[#191c22]">
      <div className="mx-auto grid max-w-[120rem] gap-10 px-4 py-14 sm:grid-cols-2 sm:px-8 lg:px-16 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <span className="font-script text-4xl text-[#0037b0]">TailoredFit</span>
          <p className="mt-3 max-w-xs text-sm text-[#5b5e6b]">{t.footerTagline}</p>
        </div>
        <nav aria-label={t.footerExplore}>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#5b5e6b] uppercase">{t.footerExplore}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {explore.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="text-[#191c22] hover:text-[#0037b0]">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t.footerLegal}>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#5b5e6b] uppercase">{t.footerLegal}</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link href="/about" className="text-[#191c22] hover:text-[#0037b0]">
                {tr.footer.about}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="text-[#191c22] hover:text-[#0037b0]">
                {tr.footer.privacy}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-[#d2d5de]">
        <div className="mx-auto flex max-w-[120rem] flex-col gap-2 px-4 py-5 text-xs text-[#5b5e6b] sm:flex-row sm:justify-between sm:px-8 lg:px-16">
          <span>
            {tr.footer.copyright(new Date().getFullYear())} · {t.projectNotice.title} · {t.heroNote}
          </span>
          <span>{t.photoCredit}</span>
        </div>
      </div>
    </footer>
  );
}
