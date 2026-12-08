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
