import { describe, expect, it, vi } from "vitest";
import { withFallback } from "../../src/ai/fallback";
import { AiRateLimitError, type AiProvider } from "../../src/ai/provider";

function fake(name: string, result: string | Error): AiProvider {
  return {
    name,
    model: `${name}-model`,
    completeJson: vi.fn(async () => {
      if (result instanceof Error) throw result;
      return result;
    }),
  };
}

describe("withFallback", () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});

  it("ilk sağlayıcı cevap verirse ikinciye gidilmez", async () => {
    const a = fake("a", "{}");
    const b = fake("b", "{}");
    const p = withFallback([a, b]);
    await expect(p.completeJson([])).resolves.toBe("{}");
    expect(b.completeJson).not.toHaveBeenCalled();
    expect(p.name).toBe("a");
  });

  it("kota dolunca sıradakine geçer, cevap vereni kaydeder", async () => {
    const p = withFallback([fake("a", new AiRateLimitError("dolu")), fake("b", '{"ok":1}')]);
    await expect(p.completeJson([])).resolves.toBe('{"ok":1}');
    expect(p.name).toBe("b");
    expect(p.model).toBe("b-model");
  });

  it("servis hatasında da sıradakine geçer", async () => {
    const p = withFallback([fake("a", new Error("500")), fake("b", "{}")]);
    await expect(p.completeJson([])).resolves.toBe("{}");
  });

  it("biri kotadaysa ve hepsi başarısızsa 'meşgul' hatası", async () => {
    const p = withFallback([fake("a", new AiRateLimitError("dolu")), fake("b", new Error("500"))]);
    await expect(p.completeJson([])).rejects.toBeInstanceOf(AiRateLimitError);
  });

  it("hiç kota hatası yoksa son hata aynen atılır", async () => {
    const p = withFallback([fake("a", new Error("ağ")), fake("b", new Error("500"))]);
    await expect(p.completeJson([])).rejects.toThrow("500");
  });

  it("hiç anahtar yoksa hemen hata", () => {
    expect(() => withFallback([])).toThrow();
  });
});
