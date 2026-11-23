"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Apple, Dumbbell, Ruler, Target, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BodyFields,
  DietFields,
  FieldError,
  GoalFields,
  TrainingFields,
} from "@/components/profile-fields";
import { profileSchema, type ProfileValues } from "@/domain/profile/onboarding-schema";
import { tr } from "@/i18n/tr";

const t = tr.settings;

function Section({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="space-y-5 border bg-card p-5 lg:p-6">
      <h2 className="flex items-center gap-3 text-xl font-extrabold tracking-tight">
        <span className="flex size-9 items-center justify-center rounded-full border-2 border-riso-ink bg-riso-yellow text-riso-ink">
          <Icon className="size-4" aria-hidden />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ProfileEditForm({ defaultValues }: { defaultValues: Partial<ProfileValues> }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saved" | "invalid" | "error">("idle");

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: "onTouched",
    defaultValues,
  });
  const { isSubmitting, isDirty } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setStatus("idle");
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (!res.ok) {
      setStatus("error");
      return;
    }
    // Kaydedilen değerler yeni varsayılan olur; "kaydedilmemiş değişiklik" durumu sıfırlanır
    form.reset(values);
    setStatus("saved");
    router.refresh();
  }, () => {
    // Hatalı alan sayfanın yukarısında kalabilir; butonun yanında da haber ver
    setStatus("invalid");
  });

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {/* Kartların boyu farklı; ızgara yerine iki bağımsız sütun, kısa kartın altında boşluk kalmaz */}
      <div className="grid items-start gap-5 2xl:grid-cols-2">
        <div className="space-y-5">
          <Section title={t.sections.body} icon={Ruler}>
            <BodyFields form={form} />
          </Section>
          <Section title={t.sections.training} icon={Dumbbell}>
            <TrainingFields form={form} />
          </Section>
        </div>
        <div className="space-y-5">
          <Section title={t.sections.goal} icon={Target}>
            <GoalFields form={form} />
          </Section>
          <Section title={t.sections.diet} icon={Apple}>
            <DietFields form={form} />
          </Section>
        </div>
      </div>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 border-2 border-riso-ink bg-riso-sheet p-4 shadow-[5px_5px_0_rgb(0_120_191/0.4)]">
        <p className="font-type flex-1 text-sm">{isDirty ? <span className="hl">{t.unsaved}</span> : <span className="text-muted-foreground">{t.intro}</span>}</p>
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? t.saving : t.save}
        </Button>
      </div>

      <div aria-live="polite" className="space-y-2 text-sm">
        {status === "saved" && (
          <p className="border-2 border-riso-ink bg-riso-blue p-3 text-white">
            {t.saved}{" "}
            <Link href="/program" className="underline">
              {t.goToProgram}
            </Link>
          </p>
        )}
        {status === "invalid" && <FieldError message={t.invalid} />}
        {status === "error" && <FieldError message={t.saveError} />}
      </div>
    </form>
  );
}
