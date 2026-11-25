"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ACTIVITIES,
  ACTIVITY_KEYS,
  estimateActivityKcal,
  type ActivityKey,
} from "@/domain/training/activity";
import {
  durationSchema,
  MAX_DURATION_MIN,
  MIN_DURATION_MIN,
} from "@/domain/training/workout-log";
import { tr } from "@/i18n/tr";

const t = tr.workout;
const DEFAULT_MINUTES = "30";

export function ActivityForm({
  date,
  workoutDayId,
  weightKg,
}: {
  date: string;
  /** Altına eklendiği antrenman; dinlenme gününde boş */
  workoutDayId: string | null;
  weightKg: number | null;
}) {
  const router = useRouter();
  const [activity, setActivity] = useState<ActivityKey>("WALKING");
  const [duration, setDuration] = useState(DEFAULT_MINUTES);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const typeId = useId();
  const durationId = useId();

  const durationMin = Number(duration);
  const durationValid = durationSchema.safeParse(durationMin).success;

  async function add() {
    setBusy(true);
    setError(false);
    setAdded(false);
    const res = await fetch("/api/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, workoutDayId, activity, durationMin }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError(true);
      return;
    }
    setDuration(DEFAULT_MINUTES);
    setAdded(true);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 sm:flex-nowrap">
        <div className="min-w-0 flex-1 basis-full space-y-1 sm:basis-auto">
          <Label htmlFor={typeId}>{t.activityLabel}</Label>
          <select
            id={typeId}
            value={activity}
            onChange={(e) => setActivity(e.target.value as ActivityKey)}
            className="h-9 w-full rounded-md border bg-card px-2 text-sm"
          >
            {ACTIVITY_KEYS.map((key) => (
              <option key={key} value={key}>
                {t.activities[key]}
              </option>
            ))}
          </select>
        </div>
        <div className="w-24 space-y-1">
          <Label htmlFor={durationId}>{t.activityDurationLabel}</Label>
          <Input
            id={durationId}
            type="number"
            inputMode="numeric"
            min={MIN_DURATION_MIN}
            max={MAX_DURATION_MIN}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </div>
        {/* Ekle butonu satırın sağında, alanlarla aynı hizada */}
        <Button type="button" className="h-9 shrink-0 self-end" disabled={busy || !durationValid} onClick={() => void add()}>
          <Plus className="size-4" aria-hidden />
          {t.addActivity}
        </Button>
      </div>

      {weightKg !== null && durationValid && (
        <p className="text-sm text-muted-foreground">
          {t.activityPreview(estimateActivityKcal(ACTIVITIES[activity], weightKg, durationMin))}
        </p>
      )}

      {added && <p className="text-sm text-muted-foreground">{t.activityAdded}</p>}
      {error && <p className="text-sm text-destructive">{t.error}</p>}
      <p className="text-xs text-muted-foreground">{t.activityNote}</p>
    </div>
  );
}
