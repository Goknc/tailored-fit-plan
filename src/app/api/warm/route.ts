/** Ana sayfa açılınca çağrılır: uyuyan sunucu, ziyaretçi demoya ya da girişe tıklamadan uyanır */
export const dynamic = "force-dynamic";

export function GET() {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
