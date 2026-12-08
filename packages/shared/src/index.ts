import { z } from "zod";

// フェーズ名は CLAUDE.md の「必ず作る機能（MVP）」に合わせている。
export const PhaseSchema = z.enum([
  "lobby",
  "posting",
  "commenting",
  "reveal",
  "result",
]);

export type Phase = z.infer<typeof PhaseSchema>;

/** ルーム ID。先頭が 0 でない 6 桁の数字の文字列（100000〜999999。例: "482915"） */
export const RoomIdSchema = z.string().regex(/^[1-9]\d{5}$/);

export type RoomId = z.infer<typeof RoomIdSchema>;

/** POST /api/rooms（部屋を作る）と GET /api/rooms/:roomId（部屋があるか）のレスポンス */
export const RoomResponseSchema = z.object({ roomId: RoomIdSchema });

export type RoomResponse = z.infer<typeof RoomResponseSchema>;

/** 1 部屋に入れる人数の上限（ホストを含む） */
export const ROOM_CAPACITY = 6;

/** 仮: 名前の長さの上限 */
export const PLAYER_NAME_MAX_LENGTH = 10;

/** 参加者の名前。前後の空白は除き、空にはできない */
export const PlayerNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(PLAYER_NAME_MAX_LENGTH);

export type PlayerName = z.infer<typeof PlayerNameSchema>;

/** コメントの長さの上限（CLAUDE.md の「フェーズの中身」） */
export const COMMENT_MAX_LENGTH = 30;

/** コメントの本文。前後の空白は除き、空にはできない */
export const CommentTextSchema = z
  .string()
  .trim()
  .min(1)
  .max(COMMENT_MAX_LENGTH);

export type CommentText = z.infer<typeof CommentTextSchema>;

/** 撮った理由の長さの上限（CLAUDE.md の「フェーズの中身」） */
export const REASON_MAX_LENGTH = 30;

/** 撮った理由の本文。前後の空白は除き、空にはできない */
export const ReasonTextSchema = z.string().trim().min(1).max(REASON_MAX_LENGTH);

export type ReasonText = z.infer<typeof ReasonTextSchema>;

/** モード。名前は仮（CLAUDE.md の「ホスト・人数・名前・モード」） */
export const ModeSchema = z.enum(["casual", "icebreak", "ideahack"]);

export type Mode = z.infer<typeof ModeSchema>;

/** API がエラーのときのレスポンス */
export const ErrorResponseSchema = z.object({ error: z.string() });

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

// ---- WebSocket のメッセージ ----
// 仮のメッセージ: 部屋の WebSocket がつながるかを確かめるためのもの（Issue #13）。
// ゲームで使うメッセージは Issue #38 で決めて、ここを置き換える。

/** 仮: メッセージの本文の長さの上限 */
export const MESSAGE_TEXT_MAX_LENGTH = 500;

/** クライアント → サーバー */
export const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("message"),
    text: z.string().min(1).max(MESSAGE_TEXT_MAX_LENGTH),
  }),
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;

/** サーバー → クライアント */
export const ServerMessageSchema = z.discriminatedUnion("type", [
  // 同じ部屋のほかの人が送ったメッセージ
  z.object({ type: z.literal("message"), text: z.string() }),
  // 送ったメッセージを受け付けなかったとき
  z.object({ type: z.literal("error"), error: z.string() }),
]);

export type ServerMessage = z.infer<typeof ServerMessageSchema>;
