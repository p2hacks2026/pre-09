import type { CommentId, RevealedComment } from "@repo/shared";

/**
 * 写真 1 枚のコメントのうち、「！」が一番多いもの。結果でオレンジの枠にする。
 * 同じ数で並んだら全部。「！」が 1 つもなければ空（「！」のないモードと、数を送らない reveal でも空）
 */
export function mostExclaimed(
  comments: readonly Pick<RevealedComment, "id" | "exclamations">[],
): ReadonlySet<CommentId> {
  const max = Math.max(0, ...comments.map((c) => c.exclamations ?? 0));
  if (max === 0) return new Set();
  return new Set(
    comments.filter((c) => c.exclamations === max).map((c) => c.id),
  );
}

/** 結果のコメントのカードに敷くオレンジの濃さ（0〜1）。はじめは「！」が 0 のとき（敷かない）、最後が一番濃い */
const EXCLAIM_TINTS = [0, 0.12, 0.26, 0.42, 0.6] as const;

/**
 * ついた「！」の数に合わせた、カードに敷くオレンジの濃さ。0 なら敷かず、多いほど段階的に濃くする。
 * 部屋の人数で最大の数が変わるので、つけられる人（書いた本人を除く参加者）のうち何人がつけたかで決める。
 * 1 人でもつけたら一番薄い色は付け、8 割以上がつけたら一番濃くする（6 人の部屋なら 1・2・3・4 個で 1 段ずつ）
 */
export function exclaimTint(count: number, possible: number): number {
  if (count <= 0) return 0;
  const steps = EXCLAIM_TINTS.length - 1;
  const ratio = Math.min(1, count / Math.max(1, possible));
  return EXCLAIM_TINTS[Math.ceil(ratio * steps)] ?? 0;
}
