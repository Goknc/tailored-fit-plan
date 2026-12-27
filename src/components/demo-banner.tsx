"use client";

import { useEffect } from "react";
import { Eye } from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { toast } from "@/components/toaster";
import { DEMO_BLOCKED_HEADER } from "@/domain/demo";
import { tr } from "@/i18n/tr";

/**
 * Demo hesabında sayfanın üstünde duran bilgi şeridi. Sunucunun reddettiği her değişiklikte
 * nedenini bildirimle söyler; formların tek tek demo hesabını bilmesi gerekmez.
 */
export function DemoBanner() {
  useEffect(() => {
    const original = window.fetch;
    const wrapped: typeof fetch = async (...args) => {
      const res = await original(...args);
      if (res.headers.has(DEMO_BLOCKED_HEADER)) toast(tr.demo.blocked, "warning");
      return res;
    };
    window.fetch = wrapped;
    return () => {
      if (window.fetch === wrapped) window.fetch = original;
    };
  }, []);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-tone-blue-soft px-4 py-2 text-sm text-tone-blue-text sm:px-6 lg:px-8 2xl:px-12">
      <p className="flex items-center gap-2">
        <Eye className="size-4 shrink-0" aria-hidden />
        {tr.demo.banner}
      </p>
      <GoogleSignInButton className="h-8 px-3 text-xs" />
    </div>
  );
}
