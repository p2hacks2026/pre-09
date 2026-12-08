import {
  type ErrorResponse,
  JoinRequestSchema,
  type JoinResponse,
  PhaseSchema,
  ROOM_CAPACITY,
  type RoomId,
  RoomIdSchema,
  type RoomResponse,
  SessionTokenSchema,
} from "@repo/shared";
import { type Context, Hono } from "hono";
import type { JoinFailure } from "./room";

export { Room } from "./room";
export { RoomRegistry } from "./roomRegistry";

type AppContext = Context<{ Bindings: Env }>;

const app = new Hono<{ Bindings: Env }>();

/** 使用中のルーム ID の台帳（アプリ全体で 1 つ） */
const registry = (env: Env) => env.ROOM_REGISTRY.getByName("global");

/** 部屋の Durable Object */
const roomObject = (env: Env, objectId: string) =>
  env.ROOMS.get(env.ROOMS.idFromString(objectId));

const error = (message: string): ErrorResponse => ({ error: message });

const INVALID_ROOM_ID = "ルーム ID は 0 から始まらない 6 桁の数字です";
const ROOM_NOT_FOUND = "この部屋は見つかりません";
const INVALID_NAME = "名前を入れてください";

const JOIN_FAILURE_MESSAGES: Record<JoinFailure, string> = {
  full: `この部屋はいっぱいです（${ROOM_CAPACITY} 人まで）`,
  started: "この部屋はもう始まっています",
};

/** URL のルーム ID を確かめ、部屋の Durable Object の ID を探す。だめならエラーのレスポンスを返す */
async function findRoom(
  c: AppContext,
): Promise<{ roomId: RoomId; objectId: string } | Response> {
  const roomId = RoomIdSchema.safeParse(c.req.param("roomId"));
  if (!roomId.success) return c.json(error(INVALID_ROOM_ID), 400);
  const objectId = await registry(c.env).find(roomId.data);
  if (!objectId) return c.json(error(ROOM_NOT_FOUND), 404);
  return { roomId: roomId.data, objectId };
}

/** リクエストの本文から名前を読む。正しくなければ null */
async function readJoinRequest(c: AppContext) {
  const json: unknown = await c.req.json().catch(() => null);
  const result = JoinRequestSchema.safeParse(json);
  return result.success ? result.data : null;
}

// 動作確認用のエンドポイント。
app.get("/api/health", (c) => {
  return c.json({ status: "ok", phases: PhaseSchema.options });
});

// 部屋を作る。サーバーが 6 桁のルーム ID を発行し、作った人をホストとして参加させる
app.post("/api/rooms", async (c) => {
  const body = await readJoinRequest(c);
  if (!body) return c.json(error(INVALID_NAME), 400);
  const { roomId, objectId } = await registry(c.env).create();
  const result = await roomObject(c.env, objectId).addPlayer(
    roomId,
    body.name,
    true,
  );
  if (!result.ok) {
    return c.json(error("部屋を作れませんでした"), 500);
  }
  return c.json(result.value satisfies JoinResponse, 201);
});

// 部屋があるか確かめる
app.get("/api/rooms/:roomId", async (c) => {
  const room = await findRoom(c);
  if (room instanceof Response) return room;
  return c.json({ roomId: room.roomId } satisfies RoomResponse);
});

// 部屋に参加する。参加者 ID と、本人だけが知るトークンを返す
app.post("/api/rooms/:roomId/players", async (c) => {
  const room = await findRoom(c);
  if (room instanceof Response) return room;
  const body = await readJoinRequest(c);
  if (!body) return c.json(error(INVALID_NAME), 400);
  const result = await roomObject(c.env, room.objectId).addPlayer(
    room.roomId,
    body.name,
    false,
  );
  if (!result.ok) {
    return c.json(error(JOIN_FAILURE_MESSAGES[result.reason]), 409);
  }
  return c.json(result.value satisfies JoinResponse, 201);
});

// 待機画面の「退出」。トークンは Authorization ヘッダーで送る（URL には入れない）
app.delete("/api/rooms/:roomId/players/me", async (c) => {
  const room = await findRoom(c);
  if (room instanceof Response) return room;
  const token = SessionTokenSchema.safeParse(
    c.req.header("Authorization")?.replace(/^Bearer /, ""),
  );
  if (!token.success) {
    return c.json(error("この部屋の参加者ではありません"), 401);
  }
  const result = await roomObject(c.env, room.objectId).removePlayer(
    token.data,
  );
  switch (result) {
    case "ok":
      return c.body(null, 204);
    case "invalid":
      return c.json(error("この部屋の参加者ではありません"), 401);
    case "started":
      return c.json(error("ゲームが始まったあとは退出できません"), 409);
  }
});

// 部屋の WebSocket につなぐ。つないだら最初に hello でトークンを送る
app.get("/api/rooms/:roomId/ws", async (c) => {
  if (c.req.header("Upgrade") !== "websocket") {
    return c.json(error("WebSocket で接続してください"), 426);
  }
  const room = await findRoom(c);
  if (room instanceof Response) return room;
  return roomObject(c.env, room.objectId).fetch(c.req.raw);
});

export default app;
