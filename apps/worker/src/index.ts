import {
  type ErrorResponse,
  PhaseSchema,
  RoomIdSchema,
  type RoomResponse,
} from "@repo/shared";
import { Hono } from "hono";

export { Room } from "./room";
export { RoomRegistry } from "./roomRegistry";

const app = new Hono<{ Bindings: Env }>();

/** 使用中のルーム ID の台帳（アプリ全体で 1 つ） */
const registry = (env: Env) => env.ROOM_REGISTRY.getByName("global");

const error = (message: string): ErrorResponse => ({ error: message });

// 動作確認用のエンドポイント。
app.get("/api/health", (c) => {
  return c.json({ status: "ok", phases: PhaseSchema.options });
});

// 部屋を作る。サーバーが 6 桁のルーム ID を発行する
app.post("/api/rooms", async (c) => {
  const roomId = await registry(c.env).create();
  return c.json({ roomId } satisfies RoomResponse, 201);
});

// 部屋があるか確かめる（参加する前に、ルーム ID が正しいかを画面に出すため）
app.get("/api/rooms/:roomId", async (c) => {
  const roomId = RoomIdSchema.safeParse(c.req.param("roomId"));
  if (!roomId.success) {
    return c.json(error("ルーム ID は 0 から始まらない 6 桁の数字です"), 400);
  }
  const objectId = await registry(c.env).find(roomId.data);
  if (!objectId) {
    return c.json(error("この部屋は見つかりません"), 404);
  }
  return c.json({ roomId: roomId.data } satisfies RoomResponse);
});

// 部屋に参加する。部屋の Durable Object の WebSocket につなぐ
app.get("/api/rooms/:roomId/ws", async (c) => {
  if (c.req.header("Upgrade") !== "websocket") {
    return c.json(error("WebSocket で接続してください"), 426);
  }
  const roomId = RoomIdSchema.safeParse(c.req.param("roomId"));
  if (!roomId.success) {
    return c.json(error("ルーム ID は 0 から始まらない 6 桁の数字です"), 400);
  }
  const objectId = await registry(c.env).find(roomId.data);
  if (!objectId) {
    return c.json(error("この部屋は見つかりません"), 404);
  }
  const room = c.env.ROOMS.get(c.env.ROOMS.idFromString(objectId));
  return room.fetch(c.req.raw);
});

export default app;
