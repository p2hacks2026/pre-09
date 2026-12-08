import type { PlayerName, RoomId } from "@repo/shared";

/** いま入っている部屋 */
export type Room = {
  roomId: RoomId;
  /** 自分の名前 */
  playerName: PlayerName;
  /** 自分がホスト（部屋を作った人）か */
  isHost: boolean;
};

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
