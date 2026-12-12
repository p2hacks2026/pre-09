import { describe, expect, it } from "vitest";
import { cardFilename } from "./cardFilename";

describe("cardFilename", () => {
  const date = new Date(2026, 11, 2, 9, 5, 7);

  it("写真 1 枚ぶんは、日付・時刻・番号を入れる", () => {
    expect(cardFilename(date, 3)).toBe("mikata-20261202-0905-3.jpg");
  });

  it("まとめた画像は、番号を入れない", () => {
    expect(cardFilename(date)).toBe("mikata-20261202-0905.jpg");
  });
});
