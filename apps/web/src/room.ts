import {
  DiscordRoomIdSchema,
  type JoinResponse,
  type RoomId,
  RoomIdSchema,
} from "@repo/shared";

/**
 * いま入っている部屋と、自分の参加者 ID・トークン。
 * 名前やホストかどうかは、サーバーから届く部屋の状態（RoomState）で見る
 */
export type Room = JoinResponse;

/**
 * Discord の部屋か。Discord の部屋は、同じアクティビティのインスタンスの人が自動で入るので、
 * 人に教えるルーム ID がなく、画面にも出さない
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

/** 読みやすいように、3 桁ずつ区切って見せる（例: "482 915"） */
export function formatRoomId(roomId: RoomId): string {
  return `${roomId.slice(0, 3)} ${roomId.slice(3)}`;
}

const ROOM_PATH_PREFIX = "/room/";

/** 開くと部屋に参加できる URL（例: "https://mikata.hiraganas.workers.dev/room/482915"） */
export function roomUrl(roomId: RoomId, origin: string): string {
  return `${origin}${ROOM_PATH_PREFIX}${roomId}`;
}

/** パスがルームの URL なら、そのルーム ID。後ろの「/」はあってもなくてもよい */
export function roomIdFromPath(pathname: string): RoomId | null {
  if (!pathname.startsWith(ROOM_PATH_PREFIX)) return null;
  const roomId = RoomIdSchema.safeParse(
    pathname.slice(ROOM_PATH_PREFIX.length).replace(/\/+$/, ""),
  );
  return roomId.success ? roomId.data : null;
}
