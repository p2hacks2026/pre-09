import {
  DiscordRoomIdSchema,
  type JoinResponse,
  type RoomId,
} from "@repo/shared";

/**
 * いま入っている部屋と、自分の参加者 ID・トークン。
 * 名前やホストかどうかは、サーバーから届く部屋の状態（RoomState）で見る
 */
export type Room = JoinResponse;

/**
 * Discord の部屋か。Discord の部屋は、同じアクティビティのインスタンスの人が自動で入るので、
 * ルーム ID（口で伝えるもの）がなく、画面にも出さない
 */
export function isDiscordRoom(room: Room): boolean {
  return DiscordRoomIdSchema.safeParse(room.roomId).success;
}

/** 入力されたルーム ID を、半角の数字だけにする（全角の数字は半角に直し、6 桁で切る） */
export function normalizeRoomIdInput(value: string): string {
  return value
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\D/g, "")
    .slice(0, 6);
}

/** 口で伝えやすいように、3 桁ずつ区切って見せる（例: "482 915"） */
export function formatRoomId(roomId: RoomId): string {
  return `${roomId.slice(0, 3)} ${roomId.slice(3)}`;
}
