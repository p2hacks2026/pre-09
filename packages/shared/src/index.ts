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

// ---- 参加者 ----

/** 参加者 ID。サーバーが発行する。ほかの参加者にも見える */
export const PlayerIdSchema = z.string().min(1).max(64);

export type PlayerId = z.infer<typeof PlayerIdSchema>;

/** 本人だけが知るトークン。サーバーが発行する。ほかの参加者には送らない */
export const SessionTokenSchema = z.string().min(1).max(128);

export type SessionToken = z.infer<typeof SessionTokenSchema>;

/** POST /api/rooms（部屋を作る）と POST /api/rooms/:roomId/players（参加する）のリクエスト */
export const JoinRequestSchema = z.object({ name: PlayerNameSchema });

export type JoinRequest = z.infer<typeof JoinRequestSchema>;

/** POST /api/rooms と POST /api/rooms/:roomId/players のレスポンス。自分の参加者 ID とトークン */
export const JoinResponseSchema = z.object({
  roomId: RoomIdSchema,
  playerId: PlayerIdSchema,
  token: SessionTokenSchema,
});

export type JoinResponse = z.infer<typeof JoinResponseSchema>;

/** 部屋の状態に入れる参加者。トークンは入れない */
export const PlayerSchema = z.object({
  id: PlayerIdSchema,
  name: z.string(),
  isHost: z.boolean(),
  /** WebSocket がつながっているか。切れていても参加者は消さず「切断中」にする */
  connected: z.boolean(),
});

export type Player = z.infer<typeof PlayerSchema>;

/**
 * サーバーが送る部屋の状態（スナップショット）。受け取る人ごとにサーバーが作る。
 * 撮った理由・コメント・投稿者など、本人以外に見せないものは、この形に足すときも本人の分だけにする
 */
export const RoomStateSchema = z.object({
  roomId: RoomIdSchema,
  phase: PhaseSchema,
  /** 参加した順 */
  players: z.array(PlayerSchema),
});

export type RoomState = z.infer<typeof RoomStateSchema>;

// ---- WebSocket のメッセージ ----

/** クライアント → サーバー */
export const ClientMessageSchema = z.discriminatedUnion("type", [
  // つないだら最初に送る。トークンで参加者を見分ける（再接続も同じ）
  z.object({ type: z.literal("hello"), token: SessionTokenSchema }),
  // 待機画面で、自分の名前を変える
  z.object({ type: z.literal("rename"), name: PlayerNameSchema }),
  // 待機画面で、ホストがほかの参加者にホストを譲る
  z.object({ type: z.literal("transferHost"), playerId: PlayerIdSchema }),
  // 待機画面で、ホストがほかの参加者を部屋から外す
  z.object({ type: z.literal("kick"), playerId: PlayerIdSchema }),
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;

/** サーバー → クライアント */
export const ServerMessageSchema = z.discriminatedUnion("type", [
  // 部屋の状態。つないだときと、変わったときに送る
  z.object({ type: z.literal("state"), state: RoomStateSchema }),
  // 送ったメッセージを受け付けなかったとき
  z.object({ type: z.literal("error"), error: z.string() }),
]);

export type ServerMessage = z.infer<typeof ServerMessageSchema>;

/** サーバーが WebSocket を閉じるときの理由（4000〜4999 はアプリが自由に使える） */
export const CloseCode = {
  /** トークンが正しくない（部屋から退出した・部屋がなくなった など）。つなぎ直しても戻れない */
  InvalidSession: 4001,
  /** 同じ参加者が別の接続でつないだので、古いほうを閉じた */
  Replaced: 4002,
  /** ホストに部屋から外された。つなぎ直しても戻れない */
  Kicked: 4003,
} as const;
