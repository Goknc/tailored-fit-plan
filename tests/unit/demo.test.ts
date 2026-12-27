import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_USER_ID, isAuthPathOpenToDemo, isDemoUser } from "../../src/domain/demo";

const API_DIR = join(__dirname, "../../src/app/api");

const routes = readdirSync(API_DIR, { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith("route.ts"))
  .map((path) => path.replaceAll("\\", "/"));

/** Dosyadaki veri değiştiren işleyiciler: [ad, gövde] */
function writers(path: string): [string, string][] {
  const parts = readFileSync(join(API_DIR, path), "utf8").split(/export async function /).slice(1);
  return parts
    .map((part): [string, string] => [part.slice(0, part.indexOf("(")), part])
    .filter(([name]) => name !== "GET");
}

describe("demo hesabı salt okunur", () => {
  it("yalnızca demo kullanıcısını tanır", () => {
    expect(isDemoUser(DEMO_USER_ID)).toBe(true);
    expect(isDemoUser("baska-kullanici")).toBe(false);
  });

  const cases = routes
    .filter((path) => !path.startsWith("auth/"))
    .flatMap((path) => writers(path).map(([name, body]) => ({ name, path, body })));

  it("veri değiştiren uçları bulur", () => expect(cases.length).toBeGreaterThanOrEqual(25));

  // Yeni bir uç eklenip kontrol unutulursa burada yakalanır
  it.each(cases)("$name /api/$path demo hesabını işlemden önce reddeder", ({ body }) => {
    const guard = body.indexOf("const blocked = rejectDemo(session.user.id);\n  if (blocked) return blocked;".replace("\n", body.includes("\r\n") ? "\r\n" : "\n"));
    expect(guard).toBeGreaterThan(0);
    // Kontrolden önce oturum okuma dışında bekleyen iş yok
    expect(body.slice(0, guard).match(/await /g)).toHaveLength(1);
  });

  it("işleyiciler yalnızca taranan biçimde dışa aktarılır", () => {
    for (const path of routes.filter((p) => !p.startsWith("auth/"))) {
      expect(readFileSync(join(API_DIR, path), "utf8")).not.toMatch(/export (const|\{)[^;]*\b(POST|PUT|PATCH|DELETE)\b/);
    }
  });

  it("giriş uçlarından yalnızca gerekli olanlar açık", () => {
    for (const path of ["get-session", "sign-out", "sign-in/social", "callback/google"]) {
      expect(isAuthPathOpenToDemo(`/api/auth/${path}`)).toBe(true);
    }
    for (const path of ["update-user", "delete-user", "link-social", "list-sessions", "revoke-sessions", "sign-out/x", "callback/google/../x"]) {
      expect(isAuthPathOpenToDemo(`/api/auth/${path}`)).toBe(false);
    }
  });
});
