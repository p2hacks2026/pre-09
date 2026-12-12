import {
  PHOTO_MAX_BYTES,
  type Phase,
  type PlayerId,
  type PostId,
  PostIdSchema,
  RESULT_SUMMARY_FIELD,
  RESULT_SUMMARY_MAX_BYTES,
  ROOM_CAPACITY,
} from "@repo/shared";
import { roomPhotoPrefix } from "./cleanup";

// 写真のアップロードと配信で使う関数。部屋の Durable Object（room.ts）と Worker（index.ts）から使う。
// 決まりごとは apps/worker/CLAUDE.md の「写真」にある

/** JPEG のファイルの先頭のバイト（SOI マーカーと、次のマーカーの 0xFF） */
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/** ファイルの先頭のバイトが JPEG か */
export function isJpeg(bytes: Uint8Array): boolean {
  return JPEG_MAGIC.every((b, i) => bytes[i] === b);
}

/**
 * リクエストの本文を maxBytes まで読む。超えたら読むのをやめて null を返す。
 * Content-Length は送る側が自由に書けるので、実際に読んだ量で確かめる
 */
export async function readBodyUpTo(
  body: ReadableStream<Uint8Array> | null,
  maxBytes: number,
): Promise<Uint8Array | null> {
  if (!body) return new Uint8Array();
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

/**
 * 結果の画像（写真に虫眼鏡を重ねたもの）をまとめて送るリクエストの、本文の大きさの上限。
 * 1 部屋の人数ぶんの写真と、まとめ画像と、multipart の区切りなどの分
 */
export const RESULT_IMAGES_MAX_BYTES =
  PHOTO_MAX_BYTES * ROOM_CAPACITY + RESULT_SUMMARY_MAX_BYTES + 64 * 1024;

/** 結果の画像 */
export type ResultImages = {
  /** 投稿 ID ごとの、写真に虫眼鏡を重ねた画像 */
  photos: Map<PostId, ArrayBuffer>;
  /** 全部の写真の視点カードを 1 枚に並べた、まとめ画像。画面で作れなかったときは null */
  summary: ArrayBuffer | null;
};

/**
 * 結果の画像を読む。multipart の本文に、名前を投稿 ID にした JPEG のファイルを写真の数だけ入れ、
 * まとめ画像があれば RESULT_SUMMARY_FIELD の名前で入れる。
 * どれか 1 つでも正しくなければ（ファイルでない・名前が投稿 ID でない・同じ名前が 2 つ・大きすぎる・JPEG でない）、
 * 全部を断って null を返す。ゲームに出た写真とちょうど同じかは、部屋の Durable Object で確かめる
 */
export async function readResultImages(
  form: FormData,
): Promise<ResultImages | null> {
  const photos = new Map<PostId, ArrayBuffer>();
  let summary: ArrayBuffer | null = null;
  for (const [name, value] of form.entries()) {
    const isSummary = name === RESULT_SUMMARY_FIELD;
    const maxBytes = isSummary ? RESULT_SUMMARY_MAX_BYTES : PHOTO_MAX_BYTES;
    if (typeof value === "string" || value.size > maxBytes) return null;
    const bytes = await value.arrayBuffer();
    if (!isJpeg(new Uint8Array(bytes))) return null;
    if (isSummary) {
      if (summary) return null;
      summary = bytes;
      continue;
    }
    const postId = PostIdSchema.safeParse(name);
    if (!postId.success || photos.has(postId.data)) return null;
    photos.set(postId.data, bytes);
  }
  if (photos.size === 0 || photos.size > ROOM_CAPACITY) return null;
  return { photos, summary };
}

/**
 * 新しい写真の R2 のキー。部屋の後片付け（#42）で部屋ごとに消せるよう、部屋の Durable Object の ID で分ける。
 * 誰が撮ったかが分かる情報（参加者 ID など）は入れない
 */
export function newPhotoKey(roomObjectId: string): string {
  return `${roomPhotoPrefix(roomObjectId)}${crypto.randomUUID()}.jpg`;
}

/** 写真を見せてよいかを決めるのに使う、投稿の中身 */
export type PhotoPost = {
  authorId: PlayerId;
  /** 撮った理由。撮った理由まで投稿し終えるまでは null */
  reason: string | null;
};

/**
 * viewerId の人に、この投稿の写真を見せてよいか。
 * - 自分の写真は、いつでも見られる
 * - ほかの人の写真は、commenting から。撮った理由まで投稿し終えた写真だけ
 *   （写真だけで終わった投稿は、写真なしとして進むので、ゲームに出ない）
 * - 観戦している人（watching。Discord でゲームの途中に開いた人）は、reveal から
 */
export function canViewPhoto(
  phase: Phase,
  viewerId: PlayerId,
  post: PhotoPost,
  watching = false,
): boolean {
  if (post.authorId === viewerId) return true;
  switch (phase) {
    case "lobby":
    case "posting":
      return false;
    case "commenting":
      return !watching && post.reason !== null;
    case "reveal":
    case "result":
      return post.reason !== null;
  }
}
