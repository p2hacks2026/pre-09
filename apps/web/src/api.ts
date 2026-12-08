import {
  ErrorResponseSchema,
  JoinResponseSchema,
  type PlayerName,
  type RoomId,
} from "@repo/shared";
import type { Room } from "./room";

/** 画面にそのまま出せるメッセージを持つエラー */
export class ApiError extends Error {}

const NETWORK_ERROR =
  "サーバーにつながりませんでした。もう一度試してください。";

async function request(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new ApiError(NETWORK_ERROR);
  }
}

/** サーバーが返したエラーのメッセージ。読めなければ null */
async function serverMessage(res: Response): Promise<string | null> {
  const result = ErrorResponseSchema.safeParse(
    await res.json().catch(() => null),
  );
  return result.success ? result.data.error : null;
}

const postJson = (input: string, body: unknown) =>
  request(input, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** 部屋を作り、ホストとして参加する */
export async function createRoom(name: PlayerName): Promise<Room> {
  const res = await postJson("/api/rooms", { name });
  if (!res.ok) {
    throw new ApiError("部屋を作れませんでした。もう一度試してください。");
  }
  return JoinResponseSchema.parse(await res.json());
}

/** ルーム ID の部屋に参加する */
export async function joinRoom(
  roomId: RoomId,
  name: PlayerName,
): Promise<Room> {
  const res = await postJson(`/api/rooms/${roomId}/players`, { name });
  if (res.status === 404) {
    throw new ApiError("そのルーム ID の部屋は見つかりませんでした。");
  }
  if (res.status === 409) {
    // 部屋がいっぱい・もう始まっている
    const message = await serverMessage(res);
    throw new ApiError(message ? `${message}。` : NETWORK_ERROR);
  }
  if (!res.ok) throw new ApiError(NETWORK_ERROR);
  return JoinResponseSchema.parse(await res.json());
}

/** 待機画面の「退出」。サーバーから参加者を消す */
export async function leaveRoom(room: Room): Promise<void> {
  await request(`/api/rooms/${room.roomId}/players/me`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${room.token}` },
  });
}

/** ルーム ID の部屋があるか確かめる */
export async function roomExists(roomId: RoomId): Promise<boolean> {
  const res = await request(`/api/rooms/${roomId}`);
  if (res.status === 404) return false;
  if (!res.ok) throw new ApiError(NETWORK_ERROR);
  return true;
}
