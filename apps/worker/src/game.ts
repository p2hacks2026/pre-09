import { AVATAR_COUNT, type Mode, type PlayerId } from "@repo/shared";
import {
  COMMENTING_TIME_LIMIT_PER_PHOTO_MS,
  POSTING_TIME_LIMIT_MS,
} from "./roomConfig";
import type { RevealProgress } from "./roomState";

// ゲームの進め方の決まり（CLAUDE.md の「フェーズの進め方」）。部屋の Durable Object（room.ts）から使う。
// SQLite や WebSocket に触らず、入力と出力だけで確かめられるようにしている

/** posting と commenting に制限時間があるか。アイデアハックだけ、制限時間を設けない */
export function hasTimeLimit(mode: Mode): boolean {
  return mode !== "ideahack";
}

/** posting の制限時間が切れる時刻。制限時間がなければ null */
export function postingDeadline(mode: Mode, now: number): number | null {
  return hasTimeLimit(mode) ? now + POSTING_TIME_LIMIT_MS : null;
}

/** commenting で playerId の人がコメントする写真の数（自分の写真は除く） */
export function photosToComment(
  posts: readonly { authorId: PlayerId }[],
  playerId: PlayerId,
): number {
  return posts.filter((p) => p.authorId !== playerId).length;
}

/**
 * commenting の制限時間が切れる時刻。制限時間がなければ null。
 * 写真 1 枚あたりの時間に、いちばん多く写真を見る人の枚数をかける
 * （4 人全員が投稿したら、ほかの 3 人の写真で 3 分。写真を出さなかった人は、全員の写真を見る）
 */
export function commentingDeadline(
  mode: Mode,
  now: number,
  playerIds: readonly PlayerId[],
  posts: readonly { authorId: PlayerId }[],
): number | null {
  if (!hasTimeLimit(mode)) return null;
  const photos = Math.max(
    0,
    ...playerIds.map((id) => photosToComment(posts, id)),
  );
  return now + photos * COMMENTING_TIME_LIMIT_PER_PHOTO_MS;
}

/**
 * reveal でホストが「次へ」を押したあとの位置。最後の写真まで開き終わっていたら null（result に進む）。
 * 写真ごとに、コメントを 1 件ずつ開く → 撮った理由をひっくり返す → 次の写真、の順に進む
 */
export function nextRevealProgress(
  current: RevealProgress,
  totalComments: number,
  totalPhotos: number,
): RevealProgress | null {
  if (current.openedComments < totalComments) {
    return { ...current, openedComments: current.openedComments + 1 };
  }
  if (!current.reasonRevealed) return { ...current, reasonRevealed: true };
  if (current.photoIndex + 1 < totalPhotos) {
    return {
      photoIndex: current.photoIndex + 1,
      openedComments: 0,
      reasonRevealed: false,
    };
  }
  return null;
}

/** ばらばらに並べ替えた新しい配列を返す（Fisher–Yates）。random はテストで差し替える */
export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

/**
 * 参加した人のアバターを選ぶ。同じ部屋の人と重ならないよう、まだ使われていないものから一番小さい番号を選ぶ。
 * 全部使われていたら（定員と同じ数なので、ふつうは起きない）0
 */
export function pickAvatar(used: readonly number[]): number {
  for (let i = 0; i < AVATAR_COUNT; i++) {
    if (!used.includes(i)) return i;
  }
  return 0;
}
