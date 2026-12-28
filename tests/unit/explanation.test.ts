import { describe, expect, it } from "vitest";
import { normalizeExplanation } from "../../src/domain/explanation";

describe("program açıklaması", () => {
  it("noktalı virgülü iki cümleye böler, Türkçe büyük harf kullanır", () => {
    expect(normalizeExplanation("Kalorin ayarlandı; bu açık yeter. Hazır; istersen değiştir.")).toBe("Kalorin ayarlandı. Bu açık yeter. Hazır. İstersen değiştir.");
  });

  it("çift kaçışlı satır sonunu paragrafa çevirir", () => {
    expect(normalizeExplanation("Bir.\\n\\nİki.\n\n\n\nÜç.")).toBe("Bir.\n\nİki.\n\nÜç.");
  });
});
