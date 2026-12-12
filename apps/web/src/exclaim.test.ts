import { describe, expect, it } from "vitest";
import { exclaimTint, mostExclaimed } from "./exclaim";

describe("mostExclaimed", () => {
  it("「！」が一番多いコメントを返す", () => {
    const most = mostExclaimed([
      { id: "a", exclamations: 3 },
      { id: "b", exclamations: 1 },
      { id: "c", exclamations: 0 },
    ]);
    expect([...most]).toEqual(["a"]);
  });

  it("同じ数で並んだら、全部返す", () => {
    const most = mostExclaimed([
      { id: "a", exclamations: 2 },
      { id: "b", exclamations: 2 },
      { id: "c", exclamations: 1 },
    ]);
    expect([...most]).toEqual(["a", "b"]);
  });

  it("「！」が 1 つもないとき・数がないとき・コメントがないときは、何も返さない", () => {
    expect(mostExclaimed([{ id: "a", exclamations: 0 }]).size).toBe(0);
    expect(mostExclaimed([{ id: "a", exclamations: null }]).size).toBe(0);
    expect(mostExclaimed([]).size).toBe(0);
  });
});

describe("exclaimTint", () => {
  it("0 なら敷かない", () => {
    expect(exclaimTint(0, 5)).toBe(0);
  });

  it("6 人の部屋では、4 個まで 1 段ずつ濃くなり、5 個も一番濃い色にする", () => {
    const tints = [0, 1, 2, 3, 4, 5].map((n) => exclaimTint(n, 5));
    expect(tints).toEqual([0, 0.12, 0.26, 0.42, 0.6, 0.6]);
  });

  it("人数が少なくても、つけられる人が全員つけたら一番濃い", () => {
    for (const possible of [1, 2, 3, 4]) {
      expect(exclaimTint(possible, possible)).toBe(0.6);
    }
    expect(exclaimTint(1, 3)).toBeLessThan(exclaimTint(2, 3));
  });

  it("つけられる人の数より多くても、一番濃い色のまま", () => {
    expect(exclaimTint(3, 2)).toBe(0.6);
    expect(exclaimTint(1, 0)).toBe(0.6);
  });
});
