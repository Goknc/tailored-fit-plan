import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { DEMO_USER_ID } from "@/domain/demo";

/**
 * Demo hesabına oturum açar. Adresi yoktur: dışarıdan çağrılamaz, yalnızca /demo rotası kullanır.
 * Ziyaretçinin IP adresi ve tarayıcı bilgisi oturum kaydına yazılmaz.
 */
export const demoSession = () =>
  ({
    id: "demo-session",
    endpoints: {
      openDemoSession: createAuthEndpoint({ method: "POST", metadata: { SERVER_ONLY: true } }, async (ctx) => {
        const user = await ctx.context.internalAdapter.findUserById(DEMO_USER_ID);
        if (!user) throw new Error("Demo hesabı bulunamadı");
        const session = await ctx.context.internalAdapter.createSession(user.id, false, { ipAddress: "", userAgent: "" });
        await setSessionCookie(ctx, { session, user });
        return ctx.json({ ok: true });
      }),
    },
  }) satisfies BetterAuthPlugin;
