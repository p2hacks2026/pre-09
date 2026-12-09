import { REACTION_LIMIT_PER_SECOND } from "@repo/shared";
import { describe, expect, it } from "vitest";
import {
  acceptReaction,
  commentingDeadline,
  hasTimeLimit,
  nextRevealProgress,
  photosToComment,
  postingDeadline,
  shuffle,
} from "./game";
import {
  COMMENTING_TIME_LIMIT_PER_PHOTO_MS,
  POSTING_TIME_LIMIT_MS,
} from "./roomConfig";
import type { RevealProgress } from "./roomState";

const NOW = 1_000_000;

describe("制限時間", () => {
  it("アイデアハックだけ、制限時間がない", () => {
    expect(hasTimeLimit("casual")).toBe(true);
    expect(hasTimeLimit("icebreak")).toBe(true);
    expect(hasTimeLimit("ideahack")).toBe(false);
  });

  it("posting の締め切りは、いまから制限時間のあと。アイデアハックは null", () => {
    expect(postingDeadline("casual", NOW)).toBe(NOW + POSTING_TIME_LIMIT_MS);
    expect(postingDeadline("ideahack", NOW)).toBe(null);
  });

  it("commenting では、自分の写真を除いた枚数だけコメントする", () => {
    const posts = [{ authorId: "p1" }, { authorId: "p2" }];
    expect(photosToComment(posts, "p1")).toBe(1);
    // 写真を出さなかった人は、全員の写真を見る
    expect(photosToComment(posts, "p3")).toBe(2);
  });

  it("commenting の締め切りは、写真 1 枚あたりの時間 × ほかの人の写真の枚数", () => {
    // 4 人全員が投稿したら、ほかの 3 人の写真で 3 枚分
    const players = ["p1", "p2", "p3", "p4"];
    const posts = players.map((authorId) => ({ authorId }));
    expect(commentingDeadline("casual", NOW, players, posts)).toBe(
      NOW + 3 * COMMENTING_TIME_LIMIT_PER_PHOTO_MS,
    );
  });

  it("写真を出さなかった人がいれば、その人が見る枚数に合わせる", () => {
    // p4 は写真を出していないので、3 枚とも見る（ほかの人は 2 枚）
    const players = ["p1", "p2", "p3", "p4"];
    const posts = [{ authorId: "p1" }, { authorId: "p2" }, { authorId: "p3" }];
    expect(commentingDeadline("icebreak", NOW, players, posts)).toBe(
      NOW + 3 * COMMENTING_TIME_LIMIT_PER_PHOTO_MS,
    );
  });

  it("commenting も、アイデアハックは null", () => {
    expect(
      commentingDeadline("ideahack", NOW, ["p1"], [{ authorId: "p2" }]),
    ).toBe(null);
  });
});

describe("nextRevealProgress", () => {
  const start: RevealProgress = {
    photoIndex: 0,
    openedComments: 0,
    reasonRevealed: false,
  };

  /** 最初から「次へ」を押し続けたときの位置を、result に進むまで並べる */
  function pressUntilResult(comments: number[]): RevealProgress[] {
    const steps: RevealProgress[] = [];
    let current: RevealProgress | null = start;
    while (current) {
      steps.push(current);
      current = nextRevealProgress(
        current,
        comments[current.photoIndex] ?? 0,
        comments.length,
      );
    }
    return steps;
  }

  it("写真ごとに、コメントを 1 件ずつ開く → 撮った理由をひっくり返す → 次の写真、の順に進む", () => {
    expect(pressUntilResult([2, 1])).toEqual([
      { photoIndex: 0, openedComments: 0, reasonRevealed: false },
      { photoIndex: 0, openedComments: 1, reasonRevealed: false },
      { photoIndex: 0, openedComments: 2, reasonRevealed: false },
      { photoIndex: 0, openedComments: 2, reasonRevealed: true },
      { photoIndex: 1, openedComments: 0, reasonRevealed: false },
      { photoIndex: 1, openedComments: 1, reasonRevealed: false },
      { photoIndex: 1, openedComments: 1, reasonRevealed: true },
    ]);
  });

  it("コメントのない写真は、すぐに撮った理由をひっくり返す", () => {
    expect(pressUntilResult([0])).toEqual([
      { photoIndex: 0, openedComments: 0, reasonRevealed: false },
      { photoIndex: 0, openedComments: 0, reasonRevealed: true },
    ]);
  });

  it("最後の写真の撮った理由をひっくり返したあとは、null（result に進む）", () => {
    expect(
      nextRevealProgress(
        { photoIndex: 1, openedComments: 3, reasonRevealed: true },
        3,
        2,
      ),
    ).toBe(null);
  });
});

describe("shuffle", () => {
  it("同じものを並べ替えた新しい配列を返し、元の配列は変えない", () => {
    const items = [1, 2, 3, 4, 5];
    const shuffled = shuffle(items);
    expect([...shuffled].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
    expect(shuffled).not.toBe(items);
  });

  it("乱数に合わせて並べ替える", () => {
    // 乱数がいつも 0 なら、i 番目と 0 番目を順に入れ替える
    expect(shuffle([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1]);
  });

  it("どの並びも出うる（1 番目に来るものが偏らない）", () => {
    const firsts = new Set<number>();
    for (let i = 0; i < 200; i++) firsts.add(shuffle([1, 2, 3])[0] ?? 0);
    expect(firsts).toEqual(new Set([1, 2, 3]));
  });
});

describe("acceptReaction", () => {
  it("1 秒に上限の数までは受け付け、超えた分は null", () => {
    let history: number[] = [];
    for (let i = 0; i < REACTION_LIMIT_PER_SECOND; i++) {
      const next = acceptReaction(history, NOW + i);
      expect(next).not.toBe(null);
      history = next ?? [];
    }
    expect(acceptReaction(history, NOW + 999)).toBe(null);
  });

  it("1 秒たったら、また受け付ける", () => {
    const history = Array.from(
      { length: REACTION_LIMIT_PER_SECOND },
      (_, i) => NOW + i,
    );
    // いちばん古い NOW から 1 秒たつと、1 つ空く
    expect(acceptReaction(history, NOW + 1000)).toHaveLength(
      REACTION_LIMIT_PER_SECOND,
    );
  });

  it("古い時刻は履歴から捨てる", () => {
    expect(acceptReaction([NOW - 5000, NOW - 2000], NOW)).toEqual([NOW]);
  });
});
