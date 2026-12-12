import { MODE_PROMPTS, PROMPT_INTRO_MS } from "@repo/shared";
import { describe, expect, it } from "vitest";
import {
  closesAfterLeave,
  commentingDeadline,
  endsAfterLeave,
  everyoneDone,
  HOST_AVATAR,
  hasTimeLimit,
  keepsLeaverContributions,
  nextPhotoProgress,
  nextRevealProgress,
  photosToComment,
  pickAvatar,
  pickDiscordAvatar,
  pickPrompt,
  playAgainPrompt,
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
    expect(postingDeadline("casual", NOW, false)).toBe(
      NOW + POSTING_TIME_LIMIT_MS,
    );
    expect(postingDeadline("ideahack", NOW, false)).toBe(null);
  });

  it("お題の演出を出すときは、posting の締め切りを演出のぶん延ばす", () => {
    expect(postingDeadline("icebreak", NOW, true)).toBe(
      NOW + POSTING_TIME_LIMIT_MS + PROMPT_INTRO_MS,
    );
    expect(postingDeadline("ideahack", NOW, true)).toBe(null);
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

describe("ゲームの途中の退出（#149）", () => {
  it("全員が終えたら進む。切断中の人も待つ", () => {
    expect(everyoneDone(["p1", "p2"], new Set(["p1", "p2"]))).toBe(true);
    expect(everyoneDone(["p1", "p2"], new Set(["p1"]))).toBe(false);
  });

  it("途中で抜けた人は参加者に入らないので、残った人が全員終えていれば進む", () => {
    // p3 は終えないまま抜けた
    expect(everyoneDone(["p1", "p2"], new Set(["p1", "p2"]))).toBe(true);
  });

  it("全員が抜けたら進めない（後片付けを待つ）", () => {
    expect(everyoneDone([], new Set())).toBe(false);
  });

  it("抜けた人の写真が消えて、コメントする写真がなくなった人は 0 枚になる", () => {
    // p1・p2 の 2 人が残り、p2 の写真だけが残った（抜けた p3 の写真は消えた）
    const posts = [{ authorId: "p2" }];
    expect(photosToComment(posts, "p2")).toBe(0);
    expect(photosToComment(posts, "p1")).toBe(1);
  });

  it("投稿・コメントのあいだに抜けたら消し、ひっくり返し・結果で抜けたら残す", () => {
    expect(keepsLeaverContributions("lobby")).toBe(false);
    expect(keepsLeaverContributions("posting")).toBe(false);
    expect(keepsLeaverContributions("commenting")).toBe(false);
    expect(keepsLeaverContributions("reveal")).toBe(true);
    expect(keepsLeaverContributions("result")).toBe(true);
  });

  it("ゲームの途中の退出で、つながっている参加者がいなくなったら、すぐに部屋を片付ける", () => {
    for (const phase of [
      "posting",
      "commenting",
      "reveal",
      "result",
    ] as const) {
      expect(closesAfterLeave(phase, 0)).toBe(true);
      expect(closesAfterLeave(phase, 1)).toBe(false);
    }
  });

  it("待機中の退出では、すぐには片付けない（全員の接続が切れてから時間がたったら片付ける）", () => {
    expect(closesAfterLeave("lobby", 0)).toBe(false);
  });
});

describe("endsAfterLeave", () => {
  it("投稿・コメント・ひっくり返しのあいだに 1 人だけ残ったら、ゲームを終える", () => {
    for (const phase of ["posting", "commenting", "reveal"] as const) {
      expect(endsAfterLeave(phase, 1)).toBe(true);
      expect(endsAfterLeave(phase, 2)).toBe(false);
    }
  });

  it("待機中と結果では、1 人になっても終えない", () => {
    expect(endsAfterLeave("lobby", 1)).toBe(false);
    expect(endsAfterLeave("result", 1)).toBe(false);
  });
});

describe("nextRevealProgress・nextPhotoProgress", () => {
  const start: RevealProgress = {
    photoIndex: 0,
    openedComments: 0,
    reasonRevealed: false,
    awaitingReady: false,
  };

  /** ホストの「次へ」と、みんなの「準備OK」で進めたときの位置を、result に進むまで並べる */
  function playUntilResult(comments: number[]): RevealProgress[] {
    const steps: RevealProgress[] = [];
    let current: RevealProgress | null = start;
    while (current) {
      steps.push(current);
      current = current.awaitingReady
        ? nextPhotoProgress(current, comments.length)
        : nextRevealProgress(current, comments[current.photoIndex] ?? 0);
    }
    return steps;
  }

  /** [何枚目, 開いたコメントの数, 本人のコメントをひっくり返したか, 「準備OK」を待っているか] */
  const summary = (steps: RevealProgress[]) =>
    steps.map((s) => [
      s.photoIndex,
      s.openedComments,
      s.reasonRevealed,
      s.awaitingReady,
    ]);

  it("写真ごとに、本人のコメント → みんなのコメントを 1 件ずつ → 「準備OK」を待つ → 次の写真、の順に進む", () => {
    expect(summary(playUntilResult([2, 1]))).toEqual([
      [0, 0, false, false],
      [0, 0, true, false],
      [0, 1, true, false],
      [0, 2, true, false],
      [0, 2, true, true],
      [1, 0, false, false],
      [1, 0, true, false],
      [1, 1, true, false],
      [1, 1, true, true],
    ]);
  });

  it("コメントのない写真は、本人のコメントをひっくり返したら、そのまま「準備OK」を待つ", () => {
    expect(summary(playUntilResult([0, 0]))).toEqual([
      [0, 0, false, false],
      [0, 0, true, true],
      [1, 0, false, false],
      [1, 0, true, true],
    ]);
  });

  it("もう「準備OK」を待っているなら null（次は nextPhotoProgress で進む）", () => {
    const waiting = {
      photoIndex: 0,
      openedComments: 3,
      reasonRevealed: true,
      awaitingReady: true,
    };
    expect(nextRevealProgress(waiting, 3)).toBe(null);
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

describe("pickAvatar", () => {
  it("ホストとして入る人は、乱数によらず 01（HOST_AVATAR）にする", () => {
    expect(HOST_AVATAR).toBe(0);
    expect(pickAvatar([], true, () => 0)).toBe(HOST_AVATAR);
    expect(pickAvatar([], true, () => 0.99)).toBe(HOST_AVATAR);
  });

  it("ほかの人は、01 以外のまだ使われていない番号から、乱数に合わせて選ぶ", () => {
    // 使われていないのは 2・4・5。乱数が 0 なら最初、0.99 なら最後
    expect(pickAvatar([0, 1, 3], false, () => 0)).toBe(2);
    expect(pickAvatar([0, 1, 3], false, () => 0.5)).toBe(4);
    expect(pickAvatar([0, 1, 3], false, () => 0.99)).toBe(5);
  });

  it("何度選んでも、01 と使われている番号は選ばない", () => {
    const used = [0, 2, 4];
    for (let i = 0; i < 100; i++) {
      const avatar = pickAvatar(used, false);
      expect(used).not.toContain(avatar);
      expect(avatar).not.toBe(HOST_AVATAR);
    }
  });

  it("01 が空いていても（持っていた人が抜けたあと）、ほかが空いていれば 01 は選ばない", () => {
    // 使われていないのは 0・3・5
    expect(pickAvatar([1, 2, 4], false, () => 0)).toBe(3);
    expect(pickAvatar([1, 2, 4], false, () => 0.99)).toBe(5);
  });

  it("02〜06 が全部使われていたら、空いている 01 にする", () => {
    expect(pickAvatar([1, 2, 3, 4, 5], false, () => 0.5)).toBe(HOST_AVATAR);
  });

  it("ホストのあとに 1 人ずつ入っていくと、6 人全員が違う番号になる", () => {
    const used = [pickAvatar([], true)];
    for (let i = 0; i < 5; i++) used.push(pickAvatar(used, false));
    expect([...used].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("全部使われていたら 01 にする", () => {
    expect(pickAvatar([0, 1, 2, 3, 4, 5], false)).toBe(HOST_AVATAR);
  });
});

describe("pickDiscordAvatar", () => {
  it("01 も含めて、まだ使われていない番号から、乱数に合わせて選ぶ", () => {
    // 使われていないのは 0・2・5
    expect(pickDiscordAvatar([1, 3, 4], () => 0)).toBe(0);
    expect(pickDiscordAvatar([1, 3, 4], () => 0.5)).toBe(2);
    expect(pickDiscordAvatar([1, 3, 4], () => 0.99)).toBe(5);
  });

  it("何度選んでも、使われている番号は選ばない", () => {
    const used = [0, 2, 4];
    for (let i = 0; i < 100; i++) {
      expect(used).not.toContain(pickDiscordAvatar(used));
    }
  });

  it("1 人ずつ入っていくと、6 人全員が違う番号になる", () => {
    const used: number[] = [];
    for (let i = 0; i < 6; i++) used.push(pickDiscordAvatar(used));
    expect([...used].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("全部使われていたら 0 にする", () => {
    expect(pickDiscordAvatar([0, 1, 2, 3, 4, 5])).toBe(0);
  });
});

describe("pickPrompt", () => {
  it("なしなら、お題を出さない", () => {
    expect(pickPrompt("icebreak", "none", "書いたお題", null)).toBeNull();
  });

  it("ホストが決めるなら、ホストが書いたお題を前後の空白を除いて使う", () => {
    expect(pickPrompt("casual", "host", "  駅前の不便 ", null)).toBe(
      "駅前の不便",
    );
  });

  it("ホストが決めるで、お題が空（空白だけ）なら null", () => {
    expect(pickPrompt("ideahack", "host", "   ", null)).toBeNull();
  });

  it("ランダムなら、モードのお題の候補から選ぶ（ホストが書いたお題は使わない）", () => {
    const prompts = MODE_PROMPTS.icebreak;
    expect(pickPrompt("icebreak", "random", "書いたお題", null, () => 0)).toBe(
      prompts[0],
    );
    expect(pickPrompt("icebreak", "random", "", null, () => 0.999)).toBe(
      prompts[prompts.length - 1],
    );
  });

  it("ランダムで選び直すときは、前のお題を除く", () => {
    const prompts = MODE_PROMPTS.casual;
    const previous = prompts[0] ?? "";
    for (let i = 0; i < 10; i++) {
      const picked = pickPrompt("casual", "random", "", previous, () => i / 10);
      expect(picked).not.toBe(previous);
      expect(prompts).toContain(picked);
    }
  });

  it("前のお題が候補にないとき（モードを変えたあとなど）は、全部の候補から選ぶ", () => {
    expect(
      pickPrompt("ideahack", "random", "", "ほかのモードのお題", () => 0),
    ).toBe(MODE_PROMPTS.ideahack[0]);
  });
});

describe("playAgainPrompt", () => {
  const room = {
    mode: "ideahack",
    promptStyle: "host",
    customPrompt: "駅前の不便",
    prompt: "駅前の不便",
  } as const;
  const noneRoom = { ...room, promptStyle: "none", prompt: null } as const;
  const previous = MODE_PROMPTS.casual[0] ?? "";
  const randomRoom = {
    mode: "casual",
    promptStyle: "random",
    customPrompt: "",
    prompt: previous,
  } as const;

  it("ホストが決めるで何も選ばなければ、同じお題で続ける", () => {
    expect(playAgainPrompt(room, {})).toEqual({
      prompt: "駅前の不便",
      customPrompt: "駅前の不便",
      promptStyle: "host",
    });
  });

  it("お題を書いたら、前後の空白を除いて次のお題にし、ホストが書いたお題も置き換える", () => {
    expect(playAgainPrompt(room, { prompt: "  雨の日の楽しみ " })).toEqual({
      prompt: "雨の日の楽しみ",
      customPrompt: "雨の日の楽しみ",
      promptStyle: "host",
    });
  });

  it("書いたお題が空なら、始められない", () => {
    expect(playAgainPrompt(room, { prompt: "   " })).toEqual({
      error: "お題を入れてください",
    });
    expect(
      playAgainPrompt(noneRoom, { promptStyle: "host", prompt: "  " }),
    ).toEqual({ error: "お題を入れてください" });
  });

  it("ホストが決める以外の出し方では、お題を書けない", () => {
    expect(
      playAgainPrompt(room, {
        promptStyle: "random",
        prompt: "雨の日の楽しみ",
      }),
    ).toHaveProperty("error");
    expect(
      playAgainPrompt(room, { promptStyle: "none", prompt: "雨の日の楽しみ" }),
    ).toHaveProperty("error");
  });

  it("なしで何も選ばなければ、お題なしで続ける", () => {
    expect(playAgainPrompt(noneRoom, {})).toEqual({
      prompt: null,
      customPrompt: "駅前の不便",
      promptStyle: "none",
    });
  });

  it("なしからお題を書いたら、そのお題で始め、出し方をホストが決めるに変える", () => {
    expect(
      playAgainPrompt(noneRoom, {
        promptStyle: "host",
        prompt: " 雨の日の楽しみ",
      }),
    ).toEqual({
      prompt: "雨の日の楽しみ",
      customPrompt: "雨の日の楽しみ",
      promptStyle: "host",
    });
  });

  it("ランダムで何も選ばなければ、前と違うお題を選び直す", () => {
    const result = playAgainPrompt(randomRoom, {}, () => 0);
    expect(result).toMatchObject({ promptStyle: "random" });
    if ("prompt" in result) {
      expect(result.prompt).not.toBe(previous);
      expect(MODE_PROMPTS.casual).toContain(result.prompt);
    }
  });

  it("ランダムからなしを選んだら、お題を出さない", () => {
    expect(playAgainPrompt(randomRoom, { promptStyle: "none" })).toEqual({
      prompt: null,
      customPrompt: "",
      promptStyle: "none",
    });
  });

  it("ランダムからお題を書いたら、ホストが決めるに変える", () => {
    expect(
      playAgainPrompt(randomRoom, {
        promptStyle: "host",
        prompt: "雨の日の楽しみ",
      }),
    ).toEqual({
      prompt: "雨の日の楽しみ",
      customPrompt: "雨の日の楽しみ",
      promptStyle: "host",
    });
  });

  it("なし・ホストが決めるからランダムを選んだら、モードの候補から選ぶ", () => {
    for (const from of [noneRoom, room]) {
      const result = playAgainPrompt(from, { promptStyle: "random" }, () => 0);
      expect(result).toMatchObject({ promptStyle: "random" });
      if ("prompt" in result) {
        expect(MODE_PROMPTS.ideahack).toContain(result.prompt);
      }
    }
  });
});
