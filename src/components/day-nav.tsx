import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays } from "@/domain/date";
import { isLoggableDate, MAX_DAYS_BACK } from "@/domain/nutrition/meal-log";
import { tr } from "@/i18n/tr";
import { DatePick } from "./date-pick";

const t = tr.log;

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function dayLabel(date: string, today: string): string {
  if (date === today) return t.today;
  if (date === addDays(today, -1)) return t.yesterday;
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

/**
 * Günlük sayfalarda önceki/sonraki gün gezintisi ve takvimden tarih seçimi;
 * bugün için ?date yazılmaz
 */
export function DayNav({ basePath, date, today }: { basePath: string; date: string; today: string }) {
  const prev = addDays(date, -1);
  const next = addDays(date, 1);

  return (
    <nav className="flex items-center justify-between">
      {isLoggableDate(prev, today) ? (
        <Link href={`${basePath}?date=${prev}`} aria-label={t.prevDay} className="border-2 border-riso-ink bg-riso-sheet p-1.5 hover:bg-riso-yellow">
          <ChevronLeft className="size-5" />
        </Link>
      ) : (
        <span className="size-9" />
      )}
      <DatePick
        basePath={basePath}
        date={date}
        today={today}
        min={addDays(today, -MAX_DAYS_BACK)}
        label={dayLabel(date, today)}
      />
      {date < today ? (
        <Link
          href={next === today ? basePath : `${basePath}?date=${next}`}
          aria-label={t.nextDay}
          className="border-2 border-riso-ink bg-riso-sheet p-1.5 hover:bg-riso-yellow"
        >
          <ChevronRight className="size-5" />
        </Link>
      ) : (
        <span className="size-9" />
      )}
    </nav>
  );
}
