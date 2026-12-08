import type { Phase, PlayerId, RoomId, RoomState } from "@repo/shared";

/** SQLite に保存している参加者。トークンを含むので、このままクライアントに送らない */
export type PlayerRow = {
  id: PlayerId;
  token: string;
  name: string;
  isHost: boolean;
};

/** 部屋の Durable Object が持っている、部屋の状態のもと */
export type RoomData = {
  roomId: RoomId;
  phase: Phase;
  /** 参加した順 */
  players: PlayerRow[];
  /** いま WebSocket がつながっている参加者 */
  connectedIds: ReadonlySet<PlayerId>;
};

/**
 * viewerId の参加者に送る部屋の状態を作る。
 * トークンは誰にも送らない。撮った理由・コメント・投稿者を足すときは、ここで本人の分だけに絞る（CLAUDE.md の「判断の基準」）
 */
export function roomStateFor(_viewerId: PlayerId, room: RoomData): RoomState {
  return {
    roomId: room.roomId,
    phase: room.phase,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      connected: room.connectedIds.has(p.id),
    })),
  };
}
