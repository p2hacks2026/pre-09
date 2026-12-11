// 利用規約・プライバシーポリシーを、URL で直接開けるようにする。
// Discord の Developer Portal に、アプリの利用規約とプライバシーポリシーの URL を書くため
// （https://mikata.hiraganas.workers.dev/terms と /privacy）。
// この URL を開くと、トップ画面の上に、その文書のポップアップを開いた状態で出す。
// 画面を返すのは、ほかのパスと同じく SPA のフォールバック（Worker の not_found_handling と、Service Worker の navigateFallback）

/** URL で直接開ける文書 */
export type LegalDoc = "terms" | "privacy";

const LEGAL_PATHS: Record<LegalDoc, string> = {
  terms: "/terms",
  privacy: "/privacy",
};

/** パスが文書の URL なら、その文書。後ろの「/」はあってもなくてもよい */
export function legalDocFromPath(pathname: string): LegalDoc | null {
  const path = pathname.replace(/\/+$/, "");
  for (const [doc, docPath] of Object.entries(LEGAL_PATHS)) {
    if (path === docPath) return doc as LegalDoc;
  }
  return null;
}

/** 開いたときの URL で開く文書。開いたあとは変わらないので、最初に一度だけ読む */
export const INITIAL_LEGAL_DOC = legalDocFromPath(window.location.pathname);

/**
 * 文書のポップアップを閉じたら、URL をトップ画面（/）に戻す。
 * 読み込み直したときに、また文書が開かないようにするため（履歴は増やさない）
 */
export function leaveLegalDocPath() {
  if (!legalDocFromPath(window.location.pathname)) return;
  window.history.replaceState(
    window.history.state,
    "",
    `/${window.location.search}${window.location.hash}`,
  );
}
