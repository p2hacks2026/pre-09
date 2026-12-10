import { describe, expect, it } from "vitest";
import { cleanupTime, earliest, roomPhotoPrefix } from "./cleanup";
import { newPhotoKey } from "./photo";
import {
  EMPTY_ROOM_CLEANUP_DELAY_MS,
  RESULT_CLEANUP_DELAY_MS,
} from "./roomConfig";

describe("cleanupTime", () => {
  it("どちらの条件もなければ片付けない", () => {
    expect(cleanupTime(null, null)).toBeNull();
  });

  it("result になってから決めた時間がたったら片付ける", () => {
    expect(cleanupTime(1000, null)).toBe(1000 + RESULT_CLEANUP_DELAY_MS);
  });

  it("全員の接続が切れてから決めた時間がたったら片付ける", () => {
    expect(cleanupTime(null, 1000)).toBe(1000 + EMPTY_ROOM_CLEANUP_DELAY_MS);
  });

  it("両方あれば近いほうにする", () => {
    expect(cleanupTime(1000, 1000)).toBe(
      1000 + Math.min(RESULT_CLEANUP_DELAY_MS, EMPTY_ROOM_CLEANUP_DELAY_MS),
    );
    const resultAt = 0;
    const emptySince = RESULT_CLEANUP_DELAY_MS; // result から 1 時間後に全員が切れた
    expect(cleanupTime(resultAt, emptySince)).toBe(RESULT_CLEANUP_DELAY_MS);
  });
});

describe("earliest", () => {
  it("null を除いていちばん早い時刻を返す", () => {
    expect(earliest(null, 30, 10, null)).toBe(10);
    expect(earliest(null, null)).toBeNull();
    expect(earliest()).toBeNull();
  });
});

describe("roomPhotoPrefix", () => {
  it("部屋の写真のキーは、その部屋の頭で始まり、ほかの部屋の頭では始まらない", () => {
    const key = newPhotoKey("abc");
    expect(key.startsWith(roomPhotoPrefix("abc"))).toBe(true);
    expect(key.startsWith(roomPhotoPrefix("ab"))).toBe(false);
  });
});
