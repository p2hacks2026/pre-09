import { describe, expect, it } from "vitest";
import {
  COMMENT_MAX_LENGTH,
  CommentTextSchema,
  PLAYER_NAME_MAX_LENGTH,
  PlayerNameSchema,
  REASON_MAX_LENGTH,
  ReasonTextSchema,
  RoomIdSchema,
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
