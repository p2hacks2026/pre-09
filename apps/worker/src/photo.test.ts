import {
  PHOTO_MAX_BYTES,
  type Phase,
  PhaseSchema,
  RESULT_SUMMARY_FIELD,
  RESULT_SUMMARY_MAX_BYTES,
  ROOM_CAPACITY,
} from "@repo/shared";
import { describe, expect, it } from "vitest";
import {
  canViewPhoto,
  isJpeg,
  newPhotoKey,
  readBodyUpTo,
  readResultImages,
} from "./photo";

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

describe("readResultImages", () => {
  const jpeg = (size = 8) => {
    const bytes = new Uint8Array(size);
    bytes.set([0xff, 0xd8, 0xff]);
    return new Blob([bytes], { type: "image/jpeg" });
  };
  const formOf = (...entries: [string, Blob | string][]) => {
    const form = new FormData();
    for (const [name, value] of entries) {
      if (typeof value === "string") form.append(name, value);
      else form.append(name, value, `${name}.jpg`);
    }
    return form;
  };

  it("投稿 ID ごとの JPEG を読む", async () => {
    const images = await readResultImages(
      formOf(["post-a", jpeg()], ["post-b", jpeg(16)]),
    );
    expect([...(images?.photos.keys() ?? [])]).toEqual(["post-a", "post-b"]);
    expect(images?.photos.get("post-b")?.byteLength).toBe(16);
    expect(images?.summary).toBeNull();
  });

  it("まとめ画像は、写真とは分けて読む", async () => {
    const images = await readResultImages(
      formOf(["post-a", jpeg()], [RESULT_SUMMARY_FIELD, jpeg(32)]),
    );
    expect([...(images?.photos.keys() ?? [])]).toEqual(["post-a"]);
    expect(images?.summary?.byteLength).toBe(32);
  });

  it("まとめ画像が、2 つある・大きすぎる・JPEG でない・写真がないなら、全部を断る", async () => {
    const summary = (value: Blob): [string, Blob] => [
      RESULT_SUMMARY_FIELD,
      value,
    ];
    expect(
      await readResultImages(
        formOf(["post-a", jpeg()], summary(jpeg()), summary(jpeg())),
      ),
    ).toBeNull();
    expect(
      await readResultImages(
        formOf(["post-a", jpeg()], summary(jpeg(RESULT_SUMMARY_MAX_BYTES + 1))),
      ),
    ).toBeNull();
    expect(
      await readResultImages(
        formOf(["post-a", jpeg()], summary(new Blob(["png"]))),
      ),
    ).toBeNull();
    expect(await readResultImages(formOf(summary(jpeg())))).toBeNull();
  });

  it("JPEG でない・ファイルでない・名前が空・同じ名前が 2 つなら、全部を断る", async () => {
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])]);
    expect(
      await readResultImages(formOf(["post-a", jpeg()], ["post-b", png])),
    ).toBeNull();
    expect(await readResultImages(formOf(["post-a", "文字"]))).toBeNull();
    expect(await readResultImages(formOf(["", jpeg()]))).toBeNull();
    expect(
      await readResultImages(formOf(["post-a", jpeg()], ["post-a", jpeg()])),
    ).toBeNull();
  });

  it("大きすぎる画像があれば断る", async () => {
    expect(
      await readResultImages(formOf(["post-a", jpeg(PHOTO_MAX_BYTES + 1)])),
    ).toBeNull();
  });

  it("空か、1 部屋の人数より多ければ断る", async () => {
    expect(await readResultImages(new FormData())).toBeNull();
    const many = Array.from(
      { length: ROOM_CAPACITY + 1 },
      (_, i): [string, Blob] => [`post-${i}`, jpeg()],
    );
    expect(await readResultImages(formOf(...many))).toBeNull();
  });
});
