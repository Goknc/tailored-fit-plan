"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  BodyFields,
  DietFields,
  FieldError,
  GoalFields,
  TrainingFields,
} from "@/components/profile-fields";
import { profileSchema, type ProfileValues } from "@/domain/profile/onboarding-schema";
import { toast } from "@/components/toaster";
import { tr } from "@/i18n/tr";
import { SettingsSection } from "./settings-section";

const t = tr.settings;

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
    toast(t.savedToast);
    router.refresh();
  }, () => {
    // Hatalı alan sayfanın yukarısında kalabilir; butonun yanında da haber ver
    setStatus("invalid");
  });

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <SettingsSection id="body" title={t.sections.body} hint={t.sectionHints.body}>
        <BodyFields form={form} />
      </SettingsSection>
      <SettingsSection id="goal" title={t.sections.goal} hint={t.sectionHints.goal}>
        <GoalFields form={form} />
      </SettingsSection>
      <SettingsSection id="training" title={t.sections.training} hint={t.sectionHints.training}>
        <TrainingFields form={form} />
      </SettingsSection>
      <SettingsSection id="diet" title={t.sections.diet} hint={t.sectionHints.diet}>
        <DietFields form={form} />
      </SettingsSection>

      {/* Yalnızca değişiklik varken görünen kaydetme çubuğu */}
      {(isDirty || isSubmitting) && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-2xl border bg-card/95 p-3 pl-5 shadow-lg shadow-primary/10 backdrop-blur motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
          <p className="flex flex-1 items-center gap-2.5 text-sm font-medium">
            <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
            {t.unsaved}
          </p>
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => {
              form.reset();
              setStatus("idle");
            }}
          >
            {t.discard}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t.saving : t.save}
          </Button>
        </div>
      )}

      <div aria-live="polite" className="space-y-2 text-sm">
        {status === "saved" && (
          <p className="rounded-xl bg-tone-green-soft p-3 text-tone-green-text">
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
