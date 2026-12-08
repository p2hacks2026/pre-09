import { JoinResponseSchema, type RoomId } from "@repo/shared";
import type { Room } from "./room";

// 参加者 ID とトークンを、ルーム ID ごとにブラウザに保存する。
// sessionStorage はタブごとなので、同じブラウザの別のタブは別の参加者になる。再読み込みしても消えない。
// 本番では localStorage にする（CLAUDE.md の「参加者の見分け方と再接続」。開発中の仮の形）

const sessionKey = (roomId: RoomId) => `mikata:session:${roomId}`;
/** このタブでいま入っている部屋のルーム ID。再読み込みしたときに、同じ部屋に戻るため */
const CURRENT_ROOM_KEY = "mikata:current-room";

/** プライベートブラウズなどで使えないときは、保存しないだけにする */
function storage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function tryStorage(f: (s: Storage) => void) {
  const s = storage();
  if (!s) return;
  try {
    f(s);
  } catch {
    // 容量の上限などで保存できなくても、遊ぶことはできる（再読み込みで戻れないだけ）
  }
}

export function saveSession(room: Room) {
  tryStorage((s) => {
    s.setItem(sessionKey(room.roomId), JSON.stringify(room));
    s.setItem(CURRENT_ROOM_KEY, room.roomId);
  });
}

/** このタブでいま入っている部屋。なければ null */
export function loadCurrentSession(): Room | null {
  const s = storage();
  const roomId = s?.getItem(CURRENT_ROOM_KEY);
  if (!s || !roomId) return null;
  let json: unknown;
  try {
    json = JSON.parse(s.getItem(sessionKey(roomId)) ?? "null");
  } catch {
    return null;
  }
  const result = JoinResponseSchema.safeParse(json);
  return result.success ? result.data : null;
}

/** 部屋から出たら消す */
export function clearSession(roomId: RoomId) {
  tryStorage((s) => {
    s.removeItem(sessionKey(roomId));
    if (s.getItem(CURRENT_ROOM_KEY) === roomId) s.removeItem(CURRENT_ROOM_KEY);
  });
}
