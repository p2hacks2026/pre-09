import { DurableObject } from "cloudflare:workers";
import type { RoomId } from "@repo/shared";
import { ROOM_ID_MAX_ATTEMPTS, ROOM_ID_RESERVATION_MS } from "./roomConfig";

/** ルーム ID の範囲。先頭が 0 でない 6 桁（100000〜999999） */
const ROOM_ID_MIN = 100_000;
const ROOM_ID_COUNT = 900_000;

/** 100000〜999999 の乱数を、ルーム ID の文字列にする */
function randomRoomId(): RoomId {
  // 2^32 を ROOM_ID_COUNT で割り切れる範囲だけを使い、偏りが出ないようにする
  const limit = 2 ** 32 - (2 ** 32 % ROOM_ID_COUNT);
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    const n = buf[0] ?? 0;
    if (n < limit) return String(ROOM_ID_MIN + (n % ROOM_ID_COUNT));
  }
}

/**
 * 使用中のルーム ID の台帳。アプリ全体で 1 つだけ作る（名前 "global"）。
 *
 * ルーム ID ごとに、部屋の Durable Object の ID（newUniqueId で毎回新しく作る）を持つ。
 * ルーム ID をそのまま idFromName に使うと、同じルーム ID を使い回したときに前の部屋の
 * Durable Object（とデータ）に当たってしまうため、台帳で対応を持つ形にしている。
 */
export class RoomRegistry extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(
        `CREATE TABLE IF NOT EXISTS rooms (
          room_id TEXT PRIMARY KEY,
          object_id TEXT NOT NULL,
          created_at INTEGER NOT NULL
        )`,
      );
    });
  }

  /**
   * 新しい部屋を作り、ルーム ID と部屋の Durable Object の ID を返す。
   * ルーム ID は、いま使われているルーム ID とは重ならない
   */
  async create(): Promise<{ roomId: RoomId; objectId: string }> {
    const now = Date.now();
    // 予約の期限が切れたルーム ID は消して、使い回せるようにする（仮）
    this.ctx.storage.sql.exec(
      "DELETE FROM rooms WHERE created_at < ?",
      now - ROOM_ID_RESERVATION_MS,
    );
    // Durable Object の中の処理は 1 つずつ順に動き、ここには await がないので、
    // 「空いているか確かめる」と「登録する」のあいだに、ほかの作成が割り込むことはない
    for (let i = 0; i < ROOM_ID_MAX_ATTEMPTS; i++) {
      const roomId = randomRoomId();
      const used = this.ctx.storage.sql
        .exec("SELECT 1 FROM rooms WHERE room_id = ?", roomId)
        .toArray();
      if (used.length > 0) continue;
      const objectId = this.env.ROOMS.newUniqueId().toString();
      this.ctx.storage.sql.exec(
        "INSERT INTO rooms (room_id, object_id, created_at) VALUES (?, ?, ?)",
        roomId,
        objectId,
        now,
      );
      return { roomId, objectId };
    }
    throw new Error("空いているルーム ID が見つかりませんでした");
  }

  /**
   * 部屋の後片付けで、ルーム ID を解放してほかの部屋に使い回せるようにする。
   * 予約の期限切れで、同じルーム ID がすでに別の部屋に使われていたら、そちらは消さない
   */
  async release(roomId: RoomId, objectId: string): Promise<void> {
    this.ctx.storage.sql.exec(
      "DELETE FROM rooms WHERE room_id = ? AND object_id = ?",
      roomId,
      objectId,
    );
  }

  /** ルーム ID の部屋の Durable Object の ID を返す。部屋がなければ null */
  async find(roomId: RoomId): Promise<string | null> {
    const row = this.ctx.storage.sql
      .exec<{ object_id: string }>(
        "SELECT object_id FROM rooms WHERE room_id = ? AND created_at >= ?",
        roomId,
        Date.now() - ROOM_ID_RESERVATION_MS,
      )
      .toArray()[0];
    return row?.object_id ?? null;
  }
}
