// 部屋の仮の設定。CLAUDE.md の「部屋の設計」で未決の項目（Issue #36）。決まったらここを直す。

/**
 * 仮: ルーム ID を予約しておく時間。これを過ぎたルーム ID は、ほかの部屋に使い回せる。
 * 部屋が終わったときにルーム ID を解放する処理（Issue #42）ができるまでの、仮の決め方。
 */
export const ROOM_ID_RESERVATION_MS = 24 * 60 * 60 * 1000;

/** 空いているルーム ID を探すときに、何回まで乱数を引き直すか */
export const ROOM_ID_MAX_ATTEMPTS = 20;
