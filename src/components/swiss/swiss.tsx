import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { exerciseImageUrl } from "@/domain/training/exercise-media";
import { cn } from "@/lib/utils";

/**
 * Swiss / International Typographic Style: katı 12 sütun ızgara, sola yaslı metin, saç teli
 * çizgiler, büyük tipografi, tek vurgu rengi kırmızı. Süs yok; yapıyı tipografi ve boşluk kurar.
 */
export function SwissPage({ children }: { children: ReactNode }) {
  return (
    <main className="swiss -mx-4 -my-6 min-h-svh px-4 py-8 sm:-mx-6 sm:px-8 lg:-mx-10 lg:-my-8 lg:px-14 lg:py-12">
      <div className="mx-auto max-w-[96rem]">{children}</div>
    </main>
  );
}

/** Afiş başlığı: solda küçük meta sütunu, sağda dev başlık ve kırmızı kare */
export function Poster({
  meta,
  title,
  figure,
  figureLabel,
  lead,
  links,
}: {
  meta: ReactNode[];
  title: string;
  figure: ReactNode;
  figureLabel: string;
  lead?: ReactNode;
  links?: { href: string; label: string }[];
}) {
  return (
    <header className="grid grid-cols-12 gap-x-6 gap-y-8 border-t-[6px] border-black pt-6 pb-16">
      <ul className="col-span-12 space-y-1 text-sm leading-snug md:col-span-3">
        {meta.map((m, i) => (
          <li key={i} className={i === 0 ? "font-bold" : undefined}>
            {m}
          </li>
        ))}
      </ul>
      <div className="col-span-12 md:col-span-9">
        <h1 className="text-[clamp(3rem,8vw,8rem)] leading-[0.88] font-extrabold tracking-[-0.045em]">{title}</h1>
        <div className="mt-10 grid grid-cols-9 gap-x-6">
          <div className="col-span-9 lg:col-span-5">
            <p className="text-[clamp(5rem,15vw,15rem)] leading-[0.8] font-extrabold tracking-[-0.06em] text-swiss-red tabular-nums">{figure}</p>
            <p className="mt-3 text-sm font-bold">{figureLabel}</p>
          </div>
          <div className="col-span-9 mt-8 flex flex-col justify-end gap-6 lg:col-span-4 lg:mt-0">
            {lead && <p className="max-w-sm text-xl leading-snug">{lead}</p>}
            {links && (
              <nav className="flex flex-col border-t border-black">
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="group flex items-center justify-between border-b border-black py-2.5 text-base font-semibold hover:text-swiss-red"
                  >
                    {l.label}
                    <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/** Numaralı satır: üstte saç teli, solda numara ve başlık (3 sütun), sağda içerik (9 sütun) */
export function Row({ index, title, children, className }: { index: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("grid grid-cols-12 gap-x-6 gap-y-4 border-t border-black py-10", className)}>
      <div className="col-span-12 md:col-span-3">
        <p className="text-sm font-bold text-swiss-red tabular-nums">{index}</p>
        <h2 className="mt-1 text-2xl leading-tight font-bold tracking-tight">{title}</h2>
      </div>
      <div className="col-span-12 min-w-0 md:col-span-9">{children}</div>
    </section>
  );
}

/** Değer sütunu: küçük etiket, büyük rakam, alt not */
export function Figure({ label, value, note, accent = false }: { label: string; value: ReactNode; note?: ReactNode; accent?: boolean }) {
  return (
    <div className="border-t border-black pt-3">
      <p className="text-xs font-bold">{label}</p>
      <p className={cn("mt-2 text-5xl leading-none font-extrabold tracking-[-0.04em] tabular-nums", accent && "text-swiss-red")}>{value}</p>
      {note && <p className="mt-2 text-sm text-neutral-500">{note}</p>}
    </div>
  );
}

/** İnce ölçek çubuğu: 1px çizgi üzerinde kalın dolgu; hedef aşılırsa kırmızı */
export function Scale({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  const ratio = target > 0 ? value / target : 0;
  return (
    <div className="grid grid-cols-9 items-center gap-x-6 py-3">
      <span className="col-span-9 text-sm font-bold sm:col-span-2">{label}</span>
      <div className="relative col-span-9 h-4 sm:col-span-5">
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-black" />
        <span
          aria-hidden
          className={cn("absolute top-0 left-0 h-4", ratio > 1 ? "bg-swiss-red" : "bg-black")}
          style={{ width: `${Math.min(ratio, 1) * 100}%` }}
        />
      </div>
      <span className="col-span-9 text-sm tabular-nums sm:col-span-2 sm:text-right">
        {Math.round(value)} / {target} {unit}
      </span>
    </div>
  );
}

/** Siyah-beyaz hareket fotoğrafı (nesnel fotoğraf, Swiss afişlerindeki gibi) */
export function MonoPhoto({ image, className }: { image: string | null; className?: string }) {
  return (
    <span className={cn("relative block aspect-[4/3] overflow-hidden bg-neutral-200", className)}>
      {image && <Image src={exerciseImageUrl(image)} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover grayscale contrast-125" />}
    </span>
  );
}
