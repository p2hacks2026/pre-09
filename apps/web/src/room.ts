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
  return toDigits(value).slice(0, 6);
}

/** 全角の数字を半角に直し、数字だけを残す */
function toDigits(value: string): string {
  return value
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\D/g, "");
}

/**
 * ルーム ID の入力欄が書き換わったときの、新しい中身とカーソルの位置。
 * 6 桁そろっているところの途中に数字を打ったら、カーソルの後ろの数字を上書きする
 * （間違えた数字の前にカーソルを置いて打てば、そこだけ直せる。後ろの数字は押し出さない）。
 * raw は書き換わったあとの入力欄の中身、caret はそのカーソルの位置、prevLength は前の桁数
 */
export function editRoomIdInput(
  raw: string,
  caret: number,
  prevLength: number,
): { value: string; caret: number } {
  let before = toDigits(raw.slice(0, caret));
  let after = toDigits(raw.slice(caret));
  const over = before.length + after.length - 6;
  if (before.length > 6) {
    // 6 桁ぶん以上を一度に入れた（貼り付けた）ときは入れたほうを、1 桁ずつ打ち足したときは前からの 6 桁を使う
    const inserted = before.length + after.length - prevLength;
    before = inserted >= 6 ? before.slice(-6) : before.slice(0, 6);
    after = "";
  } else if (over > 0) {
    after = after.slice(over);
  }
  return { value: before + after, caret: before.length };
}

/** 読みやすいように、3 桁ずつ区切って見せる（例: "482 915"） */
export function formatRoomId(roomId: RoomId): string {
  return `${roomId.slice(0, 3)} ${roomId.slice(3)}`;
}

/** ルーム ID を隠しているときに、代わりに出すもの（formatRoomId と同じ区切り） */
export const ROOM_ID_MASK = "••• •••";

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
