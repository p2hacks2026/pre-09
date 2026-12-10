import { type Phase, PhaseSchema } from "@repo/shared";
import { describe, expect, it } from "vitest";
import { canViewPhoto, isJpeg, newPhotoKey, readBodyUpTo } from "./photo";

/** chunks を 1 つずつ流す本文 */
function streamOf(...chunks: number[][]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new Uint8Array(chunk));
      controller.close();
    },
  });
}

describe("isJpeg", () => {
  it("JPEG の先頭なら true", () => {
    expect(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]))).toBe(true);
  });

  it("PNG・GIF・空のファイル・短すぎるファイルは false", () => {
    // PNG
    expect(isJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(false);
    // GIF
    expect(isJpeg(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBe(false);
    expect(isJpeg(new Uint8Array([]))).toBe(false);
    expect(isJpeg(new Uint8Array([0xff, 0xd8]))).toBe(false);
  });
});

describe("readBodyUpTo", () => {
  it("上限までなら、分かれて届いた本文をつなげて返す", async () => {
    const body = await readBodyUpTo(streamOf([1, 2], [3], [4, 5]), 5);
    expect(body).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
  });

  it("上限を 1 バイトでも超えたら null", async () => {
    expect(await readBodyUpTo(streamOf([1, 2], [3], [4, 5, 6]), 5)).toBe(null);
  });

  it("本文がなければ空", async () => {
    expect(await readBodyUpTo(null, 5)).toEqual(new Uint8Array());
  });
});

describe("newPhotoKey", () => {
  it("部屋ごとに分かれ、毎回違うキーになる", () => {
    const a = newPhotoKey("room-object-id");
    const b = newPhotoKey("room-object-id");
    expect(a).toMatch(/^rooms\/room-object-id\/[0-9a-f-]+\.jpg$/);
    expect(a).not.toBe(b);
  });
});

describe("canViewPhoto", () => {
  const finished = { authorId: "p1", reason: "理由" };
  const photoOnly = { authorId: "p1", reason: null };
  const allPhases = PhaseSchema.options;
  const before: Phase[] = ["lobby", "posting"];
  const after: Phase[] = ["commenting", "reveal", "result"];

  it("自分の写真は、どのフェーズでも見られる", () => {
    for (const phase of allPhases) {
      expect(canViewPhoto(phase, "p1", finished)).toBe(true);
      expect(canViewPhoto(phase, "p1", photoOnly)).toBe(true);
    }
  });

  it("ほかの人の写真は、posting までは見られない", () => {
    for (const phase of before) {
      expect(canViewPhoto(phase, "p2", finished)).toBe(false);
    }
  });

  it("ほかの人の写真は、commenting から見られる", () => {
    for (const phase of after) {
      expect(canViewPhoto(phase, "p2", finished)).toBe(true);
    }
  });

  it("撮った理由まで投稿していない写真は、ほかの人には見せない", () => {
    for (const phase of allPhases) {
      expect(canViewPhoto(phase, "p2", photoOnly)).toBe(false);
    }
  });

  it("観戦している人は、reveal からほかの人の写真を見られる（commenting では見られない）", () => {
    for (const phase of ["lobby", "posting", "commenting"] as const) {
      expect(canViewPhoto(phase, "w1", finished, true)).toBe(false);
    }
    for (const phase of ["reveal", "result"] as const) {
      expect(canViewPhoto(phase, "w1", finished, true)).toBe(true);
      expect(canViewPhoto(phase, "w1", photoOnly, true)).toBe(false);
    }
  });
});
