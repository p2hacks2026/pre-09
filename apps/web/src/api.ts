import { type RoomId, RoomResponseSchema } from "@repo/shared";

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

/** 部屋を作り、サーバーが発行したルーム ID を返す */
export async function createRoom(): Promise<RoomId> {
  const res = await request("/api/rooms", { method: "POST" });
  if (!res.ok) {
    throw new ApiError("部屋を作れませんでした。もう一度試してください。");
  }
  return RoomResponseSchema.parse(await res.json()).roomId;
}

/** ルーム ID の部屋があるか確かめる */
export async function roomExists(roomId: RoomId): Promise<boolean> {
  const res = await request(`/api/rooms/${roomId}`);
  if (res.status === 404) return false;
  if (!res.ok) throw new ApiError(NETWORK_ERROR);
  return true;
}
