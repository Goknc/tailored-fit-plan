import Link from "next/link";
import { tr } from "@/i18n/tr";

const t = tr.footer;

/** Tüm sayfaların altında; yasal metinlere her yerden ulaşılır */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex max-w-md flex-wrap items-center gap-x-4 gap-y-1 px-6 py-4 text-xs text-neutral-600">
        <span>{t.copyright(new Date().getFullYear())}</span>
        <Link href="/about" className="underline">
          {t.about}
        </Link>
        <Link href="/privacy" className="underline">
          {t.privacy}
        </Link>
      </div>
    </footer>
  );
}
