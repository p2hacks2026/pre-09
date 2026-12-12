import { describe, expect, it } from "vitest";
import { parseSettings } from "./settings";

const OFF = { privacyMode: false, highContrast: false };

describe("parseSettings", () => {
  it("保存した設定を読む", () => {
    expect(parseSettings('{"privacyMode":true,"highContrast":true}')).toEqual({
      privacyMode: true,
      highContrast: true,
    });
  });

  it("まだ保存していなければ、どちらもオフにする", () => {
    expect(parseSettings(null)).toEqual(OFF);
  });

  it("壊れているものは、どちらもオフにする", () => {
    for (const saved of ["", "{", "null", "1", '"on"', "[]"]) {
      expect(parseSettings(saved)).toEqual(OFF);
    }
  });

  it("足りないものや、オン・オフでないものは、オフにする", () => {
    expect(parseSettings('{"privacyMode":true}')).toEqual({
      privacyMode: true,
      highContrast: false,
    });
    expect(parseSettings('{"privacyMode":"yes","highContrast":1}')).toEqual(
      OFF,
    );
  });
});
