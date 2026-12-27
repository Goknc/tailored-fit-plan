import { auth } from "@/lib/auth";
import { rejectDemo } from "@/lib/demo-guard";
import { isAuthPathOpenToDemo } from "@/domain/demo";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

/** Demo oturumu yalnızca izin verilen giriş uçlarını kullanabilir */
function guard(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    if (!isAuthPathOpenToDemo(new URL(request.url).pathname)) {
      const session = await auth.api.getSession({ headers: request.headers });
      const blocked = session && rejectDemo(session.user.id);
      if (blocked) return blocked;
    }
    return handler(request);
  };
}

export const GET = guard(handlers.GET);
export const POST = guard(handlers.POST);
