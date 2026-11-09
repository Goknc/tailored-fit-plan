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
import { tr } from "@/i18n/tr";

const t = tr.settings;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <h2 className="font-semibold">{title}</h2>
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
    <form onSubmit={submit} className="space-y-6" noValidate>
      <Section title={t.sections.body}>
        <BodyFields form={form} />
      </Section>
      <Section title={t.sections.goal}>
        <GoalFields form={form} />
      </Section>
      <Section title={t.sections.training}>
        <TrainingFields form={form} />
      </Section>
      <Section title={t.sections.diet}>
        <DietFields form={form} />
      </Section>

      <div aria-live="polite" className="space-y-2 text-sm">
        {status === "saved" && (
          <p className="rounded-lg bg-emerald-500/10 p-3 text-emerald-900 dark:text-emerald-200">
            {t.saved}{" "}
            <Link href="/program" className="underline">
              {t.goToProgram}
            </Link>
          </p>
        )}
        {status === "invalid" && <FieldError message={t.invalid} />}
        {status === "error" && <FieldError message={t.saveError} />}
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting || !isDirty}>
        {isSubmitting ? t.saving : t.save}
      </Button>
    </form>
  );
}
