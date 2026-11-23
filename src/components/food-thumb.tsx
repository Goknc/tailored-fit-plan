import Image from "next/image";
import { Utensils } from "lucide-react";
import images from "../../prisma/seed-data/food-images.json";
import { cn } from "@/lib/utils";

const available = new Set(Object.keys(images));

/** Besin anahtarının fotoğrafı varsa yolu (Wikimedia Commons, kaynaklar Hakkında sayfasında) */
export function foodImageUrl(key: string): string | null {
  return available.has(key) ? `/foods/${key}.jpg` : null;
}

/** Besin listelerinde mürekkep çerçeveli kare fotoğraf; fotoğrafı olmayan besinde sarı zeminde çatal-bıçak ikonu */
export function FoodThumb({ foodKey, size = 52, className }: { foodKey: string; size?: number; className?: string }) {
  const src = foodImageUrl(foodKey);
  return (
    <span
      className={cn("print-photo relative flex shrink-0 items-center justify-center overflow-hidden border-2 border-riso-ink bg-riso-yellow/60", className)}
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={`${size * 2}px`} className="object-cover" />
      ) : (
        <Utensils className="size-1/2 text-riso-ink/70" aria-hidden />
      )}
    </span>
  );
}
