import Image from "next/image";
import images from "../../prisma/seed-data/food-images.json";
import { cn } from "@/lib/utils";
import { FOOD_CATEGORY_EMOJI } from "@/components/meal-style";

/** Fotoğraf kaynağı: yerel dosya (Wikimedia, Openverse) ya da Unsplash (kurallar gereği Unsplash adresinden gösterilir) */
export type FoodImageInfo = {
  file: string;
  page: string;
  license: string;
  artist: string;
  title?: string;
  source?: "Openverse" | "Unsplash" | "Wikimedia Commons";
  /** Unsplash ham adresi; boyut parametresi eklenerek kullanılır */
  url?: string;
  artistUrl?: string;
};

export const FOOD_IMAGES = images as Record<string, FoodImageInfo>;

/** Besin anahtarının fotoğrafı varsa adresi; `width` Unsplash fotoğraflarında istenen genişlik (px) */
export function foodImageUrl(key: string, width = 400): string | null {
  const info = FOOD_IMAGES[key];
  if (!info) return null;
  if (info.source === "Unsplash" && info.url) return `${info.url}&w=${width}&fit=crop&auto=format&q=75`;
  return `/foods/${key}.jpg`;
}

/** Unsplash fotoğrafları optimize edilmeden, doğrudan Unsplash'tan yüklenir */
export function isRemoteFoodImage(src: string): boolean {
  return src.startsWith("https://images.unsplash.com/");
}

/** Fotoğrafın altyazısı (üzerine gelince görünür): fotoğrafçı ve kaynak */
export function foodImageCredit(key: string): string | undefined {
  const info = FOOD_IMAGES[key];
  if (!info) return undefined;
  return info.source === "Unsplash" ? `Fotoğraf: ${info.artist} / Unsplash` : `Fotoğraf: ${info.artist}`;
}

/** Besin listelerinde yuvarlak köşeli kare fotoğraf; fotoğrafı olmayan besinde kategorisine göre sembol (emoji) */
export function FoodThumb({ foodKey, category, size = 72, className }: { foodKey: string; category?: string; size?: number; className?: string }) {
  const src = foodImageUrl(foodKey, size * 2);
  return (
    <span
      className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted", className)}
      style={{ width: size, height: size }}
      title={foodImageCredit(foodKey)}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={`${size * 2}px`} unoptimized={isRemoteFoodImage(src)} className="object-cover" />
      ) : (
        <span aria-hidden style={{ fontSize: size * 0.45 }}>
          {(category && FOOD_CATEGORY_EMOJI[category]) ?? "🍽️"}
        </span>
      )}
    </span>
  );
}
