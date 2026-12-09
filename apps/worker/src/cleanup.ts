import {
  EMPTY_ROOM_CLEANUP_DELAY_MS,
  RESULT_CLEANUP_DELAY_MS,
} from "./roomConfig";

// 部屋の後片付けの時刻を決める関数（apps/worker/CLAUDE.md の「後片付け」）。部屋の Durable Object（room.ts）から使う。
// SQLite や Alarm に触らず、入力と出力だけで確かめられるようにしている

/**
 * 部屋を片付ける時刻（UNIX 時間のミリ秒）。片付ける予定がなければ null。
 * resultAt は result になった時刻、emptySince は全員の接続が切れた時刻（だれかがつながっていれば null）。
 * どちらかの条件を満たしたら片付けるので、近いほうの時刻にする
 */
export function cleanupTime(
  resultAt: number | null,
  emptySince: number | null,
): number | null {
  return earliest(
    resultAt === null ? null : resultAt + RESULT_CLEANUP_DELAY_MS,
    emptySince === null ? null : emptySince + EMPTY_ROOM_CLEANUP_DELAY_MS,
  );
}

/** null を除いた中で、いちばん早い時刻。どれも null なら null */
export function earliest(...times: (number | null)[]): number | null {
  const set = times.filter((t): t is number => t !== null);
  return set.length === 0 ? null : Math.min(...set);
}

/** 部屋の写真を置く R2 のキーの頭（photo.ts の newPhotoKey と合わせる） */
export function roomPhotoPrefix(roomObjectId: string): string {
  return `rooms/${roomObjectId}/`;
}
