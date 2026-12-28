"use client";

import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { setMotion, useMotion } from "./motion-preference";

/** Akan kodu durdurur ya da yeniden başlatır; seçim cihazda saklanır */
export function MotionToggle({ stopLabel, startLabel, className }: { stopLabel: string; startLabel: string; className?: string }) {
  const motion = useMotion();
  const Icon = motion ? Pause : Play;
  return (
    <button type="button" onClick={() => setMotion(!motion)} className={cn("inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground", className)}>
      <Icon className="size-3.5" aria-hidden />
      {motion ? stopLabel : startLabel}
    </button>
  );
}
