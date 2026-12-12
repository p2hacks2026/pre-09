import { describe, expect, it } from "vitest";
import {
  AnyRoomIdSchema,
  acceptReaction,
  ClientMessageSchema,
  COMMENT_MAX_LENGTH,
  CommentTextSchema,
  CustomPromptSchema,
  DEFAULT_MAGNIFIER_SIZE,
  DEFAULT_PROMPT_STYLE,
  DISCORD_BOT_PERMISSIONS,
  DiscordRoomIdSchema,
  discordBotInstallUrl,
  hasEnoughPlayers,
  MIN_PLAYERS,
  MODE_PROMPTS,
  ModeSchema,
  PLAYER_NAME_MAX_LENGTH,
  PlayerNameSchema,
  PROMPT_INTRO_MS,
  PROMPT_MAX_LENGTH,
  REACTION_LIMIT_PER_SECOND,
  REASON_MAX_LENGTH,
  ReasonTextSchema,
  ROOM_CAPACITY,
  RoomIdSchema,
  showsPromptIntro,
} from "./index";

describe("RoomIdSchema", () => {
  it.each(["100000", "482915", "999999"])("%s を受け付ける", (id) => {
    expect(RoomIdSchema.safeParse(id).success).toBe(true);
  });

  it.each([
    ["先頭が 0", "012345"],
    ["5 桁", "12345"],
    ["7 桁", "1234567"],
    ["数字以外を含む", "12a456"],
    ["全角数字", "１２３４５６"],
    ["空", ""],
  ])("%s（%s）は受け付けない", (_, id) => {
    expect(RoomIdSchema.safeParse(id).success).toBe(false);
  });
});

describe("DiscordRoomIdSchema", () => {
  const id = `d${"0123456789abcdef".repeat(2)}`;

  it("d と 32 桁の 16 進数を受け付ける", () => {
    expect(DiscordRoomIdSchema.safeParse(id).success).toBe(true);
  });

  it.each([
    ["6 桁の数字", "482915"],
    ["d がない", id.slice(1)],
    ["31 桁", id.slice(0, -1)],
    ["大文字", id.toUpperCase()],
    ["16 進数でない文字", `d${"g".repeat(32)}`],
  ])("%s は受け付けない", (_, value) => {
    expect(DiscordRoomIdSchema.safeParse(value).success).toBe(false);
  });

  it("AnyRoomIdSchema は、6 桁のルーム ID と Discord の部屋の ID のどちらも受け付ける", () => {
    expect(AnyRoomIdSchema.safeParse("482915").success).toBe(true);
    expect(AnyRoomIdSchema.safeParse(id).success).toBe(true);
    expect(AnyRoomIdSchema.safeParse("012345").success).toBe(false);
  });
});

// 名前・コメント・撮った理由は、どれも「前後の空白を除いて 1 文字以上、上限まで」の同じ形
describe.each([
  ["PlayerNameSchema", PlayerNameSchema, PLAYER_NAME_MAX_LENGTH],
  ["CommentTextSchema", CommentTextSchema, COMMENT_MAX_LENGTH],
  ["ReasonTextSchema", ReasonTextSchema, REASON_MAX_LENGTH],
] as const)("%s", (_, schema, max) => {
  it("上限ちょうどの長さを受け付ける", () => {
    expect(schema.safeParse("あ".repeat(max)).success).toBe(true);
  });

  it("上限を 1 文字でも超えたら受け付けない", () => {
    expect(schema.safeParse("あ".repeat(max + 1)).success).toBe(false);
  });

  it("空と、空白だけは受け付けない", () => {
    expect(schema.safeParse("").success).toBe(false);
    expect(schema.safeParse("   ").success).toBe(false);
    expect(schema.safeParse("　").success).toBe(false);
  });

  it("前後の空白を除いた値を返す", () => {
    expect(schema.parse("  こんにちは  ")).toBe("こんにちは");
  });

  it("前後の空白は長さに数えない", () => {
    expect(schema.safeParse(` ${"あ".repeat(max)} `).success).toBe(true);
  });
});

// 画面の入力欄は 30 文字を超えても打てて、送るボタンを止めているだけなので、
// 30 文字の上限を最終的に守らせるのは、サーバーがこのスキーマでメッセージを確かめること（#38）
describe("ClientMessageSchema", () => {
  it.each([
    [
      "写真全体へのコメント",
      { type: "comment", postId: "post-1", text: "いい写真", point: null },
    ],
    [
      "写真の一部分へのコメント",
      {
        type: "comment",
        postId: "post-1",
        text: "ここが好き",
        point: { x: 0, y: 1, size: "large" },
      },
    ],
    ["撮った理由", { type: "post", reason: "夕焼けがきれいだった" }],
    ["モード", { type: "setMode", mode: "icebreak" }],
    ["お題の出し方", { type: "setPromptStyle", style: "host" }],
    ["ホストが書いたお題", { type: "setCustomPrompt", text: "駅前の不便" }],
    ["書きかけで空のお題", { type: "setCustomPrompt", text: "" }],
    [
      "30 文字のお題",
      { type: "setCustomPrompt", text: "あ".repeat(PROMPT_MAX_LENGTH) },
    ],
    ["ホストの次へ", { type: "advance", step: 3 }],
    ["リアクション", { type: "reaction", kind: "sparkle" }],
    ["ルームに戻る", { type: "returnToLobby" }],
    ["もう一度", { type: "playAgain" }],
    ["VC のチャットに送る", { type: "setChannelPost", enabled: false }],
    ["Bot の確かめ直し", { type: "checkDiscordBot" }],
  ])("%s を受け付ける", (_, message) => {
    expect(ClientMessageSchema.safeParse(message).success).toBe(true);
  });

  it.each([
    [
      "31 文字のコメント",
      {
        type: "comment",
        postId: "post-1",
        text: "あ".repeat(COMMENT_MAX_LENGTH + 1),
        point: null,
      },
    ],
    [
      "空のコメント",
      { type: "comment", postId: "post-1", text: "  ", point: null },
    ],
    [
      "写真の外に置いた虫眼鏡",
      {
        type: "comment",
        postId: "post-1",
        text: "ここ",
        point: { x: 1.2, y: 0.5, size: "medium" },
      },
    ],
    [
      "ない虫眼鏡の大きさ",
      {
        type: "comment",
        postId: "post-1",
        text: "ここ",
        point: { x: 0.5, y: 0.5, size: "huge" },
      },
    ],
    [
      "31 文字の撮った理由",
      { type: "post", reason: "あ".repeat(REASON_MAX_LENGTH + 1) },
    ],
    ["空の撮った理由", { type: "post", reason: "" }],
    ["ないモード", { type: "setMode", mode: "hard" }],
    ["ないお題の出し方", { type: "setPromptStyle", style: "vote" }],
    [
      "31 文字のお題",
      { type: "setCustomPrompt", text: "あ".repeat(PROMPT_MAX_LENGTH + 1) },
    ],
    ["負の step", { type: "advance", step: -1 }],
    ["ないリアクション", { type: "reaction", kind: "fire" }],
    ["送るかが真偽値でない", { type: "setChannelPost", enabled: "on" }],
    ["ない種類のメッセージ", { type: "cheat" }],
  ])("%s は受け付けない", (_, message) => {
    expect(ClientMessageSchema.safeParse(message).success).toBe(false);
  });

  // 大きさを選べるようにする前の画面（開いたままのタブ）から届いても、コメントできるようにする
  it("虫眼鏡の大きさがなければ、中にする", () => {
    const parsed = ClientMessageSchema.parse({
      type: "comment",
      postId: "post-1",
      text: "ここ",
      point: { x: 0.5, y: 0.5 },
    });
    expect(parsed.type === "comment" && parsed.point?.size).toBe(
      DEFAULT_MAGNIFIER_SIZE,
    );
  });
});

describe("お題", () => {
  it("前後の空白を除き、除いたあとの長さで 30 文字までにする", () => {
    const text = ` ${"あ".repeat(PROMPT_MAX_LENGTH)} `;
    const result = ClientMessageSchema.parse({ type: "setCustomPrompt", text });
    expect(result).toEqual({
      type: "setCustomPrompt",
      text: "あ".repeat(PROMPT_MAX_LENGTH),
    });
  });

  it("「もう一度」は、新しいお題なしでも受け付ける", () => {
    expect(ClientMessageSchema.parse({ type: "playAgain" })).toEqual({
      type: "playAgain",
    });
  });

  it("「もう一度」の新しいお題は、前後の空白を除いて 30 文字まで", () => {
    expect(
      ClientMessageSchema.parse({ type: "playAgain", prompt: " 駅前の不便 " }),
    ).toEqual({ type: "playAgain", prompt: "駅前の不便" });
    expect(
      ClientMessageSchema.safeParse({
        type: "playAgain",
        prompt: "あ".repeat(PROMPT_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  it("モードごとのはじめの出し方は、カジュアル＝なし、アイスブレイク＝ランダム、アイデアハック＝ホストが決める", () => {
    expect(DEFAULT_PROMPT_STYLE).toEqual({
      casual: "none",
      icebreak: "random",
      ideahack: "host",
    });
  });

  it.each(ModeSchema.options)(
    "%s のお題の候補は、空でなく 30 文字まで",
    (mode) => {
      const prompts = MODE_PROMPTS[mode];
      expect(prompts.length).toBeGreaterThan(0);
      for (const prompt of prompts) {
        expect(CustomPromptSchema.parse(prompt)).toBe(prompt);
      }
    },
  );
});

describe("お題の演出", () => {
  it("「はじめる」（待機のお題は null）では、お題があれば出す", () => {
    expect(showsPromptIntro(null, "好きな場所")).toBe(true);
    expect(showsPromptIntro(null, null)).toBe(false);
  });

  it("「もう一度」では、お題が変わったときだけ出す", () => {
    expect(showsPromptIntro("好きな場所", "最近のお気に入り")).toBe(true);
    expect(showsPromptIntro("好きな場所", "好きな場所")).toBe(false);
    expect(showsPromptIntro(null, null)).toBe(false);
  });

  it("全体の時間は、各段階の合計", () => {
    expect(PROMPT_INTRO_MS).toBe(5700);
  });
});

const NOW = 1_000_000;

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

describe("discordBotInstallUrl", () => {
  it("いまのサーバーに、決めた権限で Bot を追加する URL を作る", () => {
    expect(discordBotInstallUrl("111", "222")).toBe(
      "https://discord.com/oauth2/authorize?client_id=111" +
        `&permissions=${DISCORD_BOT_PERMISSIONS}&integration_type=0` +
        "&scope=bot%20applications.commands&guild_id=222&disable_guild_select=true",
    );
  });

  it("権限は、チャンネルを見る・メッセージを送信・埋め込みリンク・ファイルを添付", () => {
    expect(DISCORD_BOT_PERMISSIONS).toBe(1024 + 2048 + 16384 + 32768);
  });
});

describe("hasEnoughPlayers", () => {
  it("2 人から始められる", () => {
    expect(hasEnoughPlayers(0)).toBe(false);
    expect(hasEnoughPlayers(1)).toBe(false);
    expect(hasEnoughPlayers(MIN_PLAYERS)).toBe(true);
    expect(hasEnoughPlayers(ROOM_CAPACITY)).toBe(true);
  });
});
