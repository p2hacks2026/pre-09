import { PLAYER_NAME_MAX_LENGTH, PlayerNameSchema } from "@repo/shared";
import { describe, expect, it } from "vitest";
import {
  avatarUrlOf,
  botInGuildOf,
  buildRevealMessage,
  discordConfig,
  escapeMarkdown,
  playerNameOf,
} from "./discord";

const HASH = "0123456789abcdef0123456789abcdef";

describe("discordConfig", () => {
  const full = {
    DISCORD_CLIENT_ID: "123",
    DISCORD_CLIENT_SECRET: "secret",
    DISCORD_BOT_TOKEN: "bot",
  };

  it("3 つそろっていれば読む", () => {
    expect(discordConfig(full)).toEqual({
      clientId: "123",
      clientSecret: "secret",
      botToken: "bot",
    });
  });

  it("どれか 1 つでもない・空なら null", () => {
    expect(discordConfig({})).toBeNull();
    expect(discordConfig({ ...full, DISCORD_BOT_TOKEN: "" })).toBeNull();
    expect(discordConfig({ ...full, DISCORD_CLIENT_SECRET: 1 })).toBeNull();
  });
});

describe("playerNameOf", () => {
  const user = { username: "user_name", global_name: "表示名" };

  it("サーバーニックネーム → 表示名 → ユーザー名の順に使う", () => {
    expect(playerNameOf(user, { nick: "ニック" })).toBe("ニック");
    expect(playerNameOf(user, { nick: null })).toBe("表示名");
    expect(playerNameOf(user, null)).toBe("表示名");
    expect(playerNameOf({ ...user, global_name: null }, null)).toBe(
      "user_name",
    );
  });

  it("空白だけのニックネームは使わない", () => {
    expect(playerNameOf(user, { nick: "   " })).toBe("表示名");
  });

  it("名前の上限までで切り、参加者の名前のスキーマに合う", () => {
    const name = playerNameOf(user, { nick: "あいうえおかきくけこさしすせそ" });
    expect(name).toBe("あいうえおかきくけこ");
    expect(PlayerNameSchema.safeParse(name).success).toBe(true);
  });

  it("絵文字を途中で切らない", () => {
    const name = playerNameOf(user, { nick: "あいうえおかきくけ😀😀" });
    expect(name).toBe("あいうえおかきくけ");
    expect(name.length).toBeLessThanOrEqual(PLAYER_NAME_MAX_LENGTH);
  });
});

describe("avatarUrlOf", () => {
  const user = { id: "111", avatar: HASH };

  it("サーバープロフィールのアイコンがあれば、それを使う", () => {
    expect(avatarUrlOf(user, { avatar: `a_${HASH}` }, "222")).toBe(
      `https://cdn.discordapp.com/guilds/222/users/111/avatars/a_${HASH}.png?size=64`,
    );
  });

  it("なければ Discord のアイコン、それもなければ null", () => {
    expect(avatarUrlOf(user, { avatar: null }, "222")).toBe(
      `https://cdn.discordapp.com/avatars/111/${HASH}.png?size=64`,
    );
    expect(avatarUrlOf({ id: "111", avatar: null }, null, null)).toBeNull();
  });

  it("ハッシュや ID の形が正しくなければ、URL に入れない", () => {
    expect(avatarUrlOf({ id: "111", avatar: "../x" }, null, null)).toBeNull();
    expect(avatarUrlOf({ id: "1/2", avatar: HASH }, null, null)).toBeNull();
    expect(avatarUrlOf(user, { avatar: HASH }, "../x")).toBe(
      `https://cdn.discordapp.com/avatars/111/${HASH}.png?size=64`,
    );
  });
});

describe("escapeMarkdown", () => {
  it("Discord の書式の記号の前に \\ を付ける", () => {
    expect(escapeMarkdown("**太字** _斜体_ `code` > 引用")).toBe(
      "\\*\\*太字\\*\\* \\_斜体\\_ \\`code\\` \\> 引用",
    );
  });

  it("ふつうの文はそのまま", () => {
    expect(escapeMarkdown("きれいな空！")).toBe("きれいな空！");
  });
});

describe("buildRevealMessage", () => {
  const input = {
    author: { name: "あおい", avatarUrl: "https://cdn.discordapp.com/x.png" },
    reason: "空が*きれい*",
    comments: [
      { authorName: "はると", text: "雲の形", pointed: true },
      { authorName: "ゆい", text: "色がいい", pointed: false },
    ],
    prompt: "好きな場所",
  };

  it("写真・撮った人・本人のコメント・みんなのコメントを 1 つの Embed にまとめる", () => {
    const { payload, filename } = buildRevealMessage(input);
    expect(payload.embeds).toHaveLength(1);
    const [embed] = payload.embeds;
    expect(embed?.author).toEqual({
      name: "あおいさんの写真",
      icon_url: "https://cdn.discordapp.com/x.png",
    });
    expect(embed?.image.url).toBe(`attachment://${filename}`);
    expect(payload.attachments).toEqual([{ id: 0, filename }]);
    expect(embed?.fields).toEqual([
      { name: "本人のコメント", value: "空が\\*きれい\\*" },
      { name: "はると（写真の一部分）", value: "雲の形" },
      { name: "ゆい", value: "色がいい" },
    ]);
    expect(embed?.footer.text).toBe("ミカタ！ ・ お題: 好きな場所");
  });

  it("誰にも通知しない", () => {
    expect(buildRevealMessage(input).payload.allowed_mentions).toEqual({
      parse: [],
    });
  });

  it("コメントがなければ、なかったと書く。お題とアイコンがなければ出さない", () => {
    const { payload } = buildRevealMessage({
      ...input,
      author: { name: "あおい", avatarUrl: null },
      comments: [],
      prompt: null,
    });
    const [embed] = payload.embeds;
    expect(embed?.author).toEqual({ name: "あおいさんの写真" });
    expect(embed?.fields[1]).toEqual({
      name: "みんなのコメント",
      value: "コメントはありませんでした",
    });
    expect(embed?.footer.text).toBe("ミカタ！");
  });
});

describe("botInGuildOf", () => {
  it.each([200, 204])("%s: 入っている", (status) => {
    expect(botInGuildOf(status)).toBe(true);
  });

  it.each([403, 404])("%s: 入っていない", (status) => {
    expect(botInGuildOf(status)).toBe(false);
  });

  it.each([401, 429, 500, 502])("%s: 分からない", (status) => {
    expect(botInGuildOf(status)).toBeNull();
  });
});
