import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isDemoUser } from "@/domain/demo";
import { getSession } from "@/lib/session";
import { ensureDemoAccount } from "@/server/demo-account";
import { tr } from "@/i18n/tr";

/**
 * Ziyaretçiyi salt okunur demo hesabına sokar; kendi hesabıyla girmiş olanın oturumuna dokunmaz.
 *
 * Günün ilk isteğinde demo verisi yeniden kurulur (~10 sn). vercel.json her gece 00:00–01:00 arası bu
 * adresi çağırır, ziyaretçi beklemez. maxDuration yazılmıyor: farklı süre, Vercel'de ayrı bir sunucu
 * işlevi demek ve ziyaretçi onun da uyanmasını bekler (varsayılan 300 sn zaten yeterli).
 */
export async function GET() {
  const session = await getSession();
  if (session && !isDemoUser(session.user.id)) redirect("/today");

  try {
    await ensureDemoAccount();
    if (!session) await auth.api.openDemoSession({ headers: await headers() });
  } catch (error) {
    console.error("Demo hesabı açılamadı:", error);
    // Yalnızca hata türü (ör. P2021); ayrıntı sunucu günlüğünde
    const { code, name } = error as { code?: string; name?: string };
    return new Response(`${tr.demo.unavailable} (${code ?? name ?? "?"})`, { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  redirect("/today");
}
