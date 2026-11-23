import Image from "next/image";
import { Dumbbell } from "lucide-react";
import { exerciseImageUrl } from "@/domain/training/exercise-media";
import { cn } from "@/lib/utils";

/**
 * Hareket görselleri yatay fotoğraflar (≈3:2); figür kesilmesin diye aynı oranda gösterilir.
 * `width` verilmezse bulunduğu alanın tamamını kaplar (kartın üst görseli).
 */
export function ExerciseThumb({
  image,
  width,
  className,
}: {
  image: string | null;
  width?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "print-photo relative flex shrink-0 items-center justify-center overflow-hidden bg-white",
        width === undefined ? "aspect-[3/2] w-full" : "border-2 border-riso-ink",
        className,
      )}
      style={width === undefined ? undefined : { width, height: Math.round((width * 2) / 3) }}
    >
      {image ? (
        <Image
          src={exerciseImageUrl(image)}
          alt=""
          fill
          sizes={width === undefined ? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" : `${width * 2}px`}
          className="object-cover"
        />
      ) : (
        <Dumbbell className="size-6 text-riso-blue" aria-hidden />
      )}
    </span>
  );
}
