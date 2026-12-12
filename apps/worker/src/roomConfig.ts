// 部屋の仮の設定。CLAUDE.md の「部屋の設計」で未決の項目（Issue #36）。決まったらここを直す。

/**
 * ルーム ID を予約しておく時間。これを過ぎたルーム ID は、ほかの部屋に使い回せる。
 * ふだんは部屋の後片付けでルーム ID を解放するので、これは後片付けが動かなかったときの保険。
 */
export const ROOM_ID_RESERVATION_MS = 24 * 60 * 60 * 1000;

/** 空いているルーム ID を探すときに、何回まで乱数を引き直すか */
export const ROOM_ID_MAX_ATTEMPTS = 20;

// 仮: 制限時間（CLAUDE.md の「フェーズの進め方」）。実際に遊んで調整する。
// アイデアハックでは使わない（制限時間を設けない）

/** posting の制限時間。お題の演出を出すときは、演出のぶんを足す（game.ts の postingDeadline） */
export const POSTING_TIME_LIMIT_MS = 3 * 60 * 1000;

/** commenting の制限時間の、写真 1 枚あたりの時間（2 枚なら 4 分、3 枚なら 6 分） */
export const COMMENTING_TIME_LIMIT_PER_PHOTO_MS = 2 * 60 * 1000;

// 部屋の後片付け（apps/worker/CLAUDE.md の「後片付け」）

/** result になってから、部屋を片付けるまでの時間 */
export const RESULT_CLEANUP_DELAY_MS = 60 * 60 * 1000;

/** ゲームの途中で、部屋の全員の接続が切れてから、部屋を片付けるまでの時間 */
export const EMPTY_ROOM_CLEANUP_DELAY_MS = 30 * 60 * 1000;

/** 待機中に、部屋の全員の接続が切れてから、部屋を片付けるまでの時間 */
export const EMPTY_LOBBY_CLEANUP_DELAY_MS = 15 * 60 * 1000;

/**
 * 待機とふりかえりで、接続が切れた人を退出したことにするまでの時間（CLAUDE.md の「退出」）。
 * 電波が一瞬切れたときや、デプロイで全員の接続が切れたときに、つなぎ直せば続けられるようにする
 */
export const DISCONNECT_LEAVE_DELAY_MS = 15 * 1000;

// Discord Activity（apps/worker/CLAUDE.md の「Discord Activity」）

/**
 * 仮: Bot がサーバーに入っているかを、部屋ごとに確かめ直す間隔の下限。
 * 画面は「アプリを追加」を押したあと、しばらく確かめ直しを頼むので、Discord の API に送りすぎないようにする
 */
export const DISCORD_BOT_CHECK_INTERVAL_MS = 5 * 1000;
