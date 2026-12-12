import { roomIdFromPath } from "./room";

// ルームの URL（/room/482915）で開いたときに、トップ画面の上に「ルームに参加」のポップアップを、
// ルーム ID を入れた状態で出す。名前を入れて「参加」を押すまでは、部屋に入らない。
// 画面を返すのは、legalLinks.ts の URL と同じく SPA のフォールバック

/** 開いたときの URL のルーム ID。ルームの URL でなければ null。開いたあとは変わらないので、最初に一度だけ読む */
export const INITIAL_INVITED_ROOM_ID = roomIdFromPath(window.location.pathname);

/**
 * 部屋に入ったか、ポップアップを閉じたら、URL をトップ画面（/）に戻す。
 * 読み込み直したときに、また参加のポップアップが開かないようにするため（履歴は増やさない）
 */
export function leaveInvitePath() {
  if (!roomIdFromPath(window.location.pathname)) return;
  window.history.replaceState(
    window.history.state,
    "",
    `/${window.location.search}${window.location.hash}`,
  );
}
