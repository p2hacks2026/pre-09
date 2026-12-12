import { JoinResponseSchema, type RoomId } from "@repo/shared";
import type { Room } from "./room";

// 参加者 ID とトークンを、ルーム ID ごとにブラウザに保存する（apps/web/CLAUDE.md の「参加者の情報の保存」）。
// - 本番（ビルドしたもの）では localStorage に置く。タブやホーム画面のアプリを閉じても、開き直せば同じ部屋に戻れる
//   （自動では戻らず、トップ画面の「再接続しますか？」で「再接続」を押したときだけ戻る。screens/ReconnectDialog.tsx）
// - 開発サーバーでは sessionStorage に置く。タブごとなので、同じブラウザの別のタブを別の参加者にして、1 台で動作確認できる

const SESSION_KEY_PREFIX = "mikata:session:";
const sessionKey = (roomId: RoomId) => `${SESSION_KEY_PREFIX}${roomId}`;
/** いま入っている部屋のルーム ID。開き直したときに、同じ部屋に戻るか聞くため */
const CURRENT_ROOM_KEY = "mikata:current-room";

/** プライベートブラウズなどで使えないときは、保存しないだけにする */
function storage(): Storage | null {
  try {
    return import.meta.env.DEV ? window.sessionStorage : window.localStorage;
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
    // 開き直したときに戻るのは、いまの部屋だけなので、前の部屋の分は消す（退出せずに閉じた部屋の分が残らないように）
    const key = sessionKey(room.roomId);
    for (const old of Object.keys(s)) {
      if (old.startsWith(SESSION_KEY_PREFIX) && old !== key) s.removeItem(old);
    }
    s.setItem(key, JSON.stringify(room));
    s.setItem(CURRENT_ROOM_KEY, room.roomId);
  });
}

/** いま入っている部屋。なければ null */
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

/** 最後に使った名前。部屋を作る・参加するときの名前の欄に、はじめから入れておく（部屋から抜けて入り直すときに、入れ直さなくてよいように） */
const LAST_NAME_KEY = "mikata:last-name";

/** 部屋に入ったときと、待機画面で名前を変えたときに保存する。サーバーには送らない */
export function saveLastName(name: string) {
  tryStorage((s) => s.setItem(LAST_NAME_KEY, name));
}

/** 最後に使った名前。なければ空 */
export function loadLastName(): string {
  try {
    return storage()?.getItem(LAST_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}
