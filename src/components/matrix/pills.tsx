import { SignInTrigger } from "@/components/sign-in-trigger";
import { tr } from "@/i18n/tr";

/** Kırmızı hap: Google ile giriş. Mavi hap: demo (düz bağlantı; next/link ön yüklemesi demo oturumu başlatırdı) */
export function Pills({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row ${className}`}>
      <SignInTrigger className="mx-pill mx-pill-red">{tr.common.signIn}</SignInTrigger>
      <a href="/demo" rel="nofollow" title={tr.demo.note} className="mx-pill mx-pill-blue">
        {tr.demo.open}
      </a>
    </div>
  );
}
