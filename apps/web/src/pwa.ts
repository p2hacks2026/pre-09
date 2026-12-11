import { useSyncExternalStore } from "react";
import { IN_DISCORD } from "./discord";

// PWA（ホーム画面に追加して使う。apps/web/CLAUDE.md の「PWA」）。
// - Service Worker を登録し、画面のファイルを端末に保存する（中身は vite.config.ts の VitePWA）。
//   開発サーバー（pnpm dev）と Discord の中では登録しない
// - 新しいバージョンは、すぐには使わない。トップ画面で「新しいバージョンがあります」と出し、「更新」を押したら切り替える
//   （遊んでいる途中に画面のファイルが入れ替わると、サーバーとのやりとりが合わなくなるおそれがあるため）。
//   押さなくても、アプリ（タブ）を全部閉じて開き直せば、新しいバージョンになる。
//   ホーム画面に追加せず、ブラウザのタブで開いたときも同じ（Service Worker はブラウザのタブでも動く）
// - Android・PC の Chrome / Edge では、「アプリとして追加」をヘルプの中から出せるよう、ブラウザの案内を取っておく

/** Chrome / Edge が「アプリとして追加」を出せるときに送ってくるイベント（TypeScript の型にまだない） */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type PwaState = {
  /** 新しいバージョンを使える（読み込み直すと切り替わる） */
  needRefresh: boolean;
  /** 「アプリとして追加」のブラウザの画面を出せる（Android・PC の Chrome / Edge） */
  canInstall: boolean;
};

/** 開いたままのアプリでも新しいバージョンに気づけるよう、確かめる間隔 */
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;
/** 「更新」を押してから、新しい Service Worker に切り替わるのを待つ長さ。過ぎたら、待たずに読み込み直す */
const UPDATE_RELOAD_TIMEOUT_MS = 3000;

let state: PwaState = { needRefresh: false, canInstall: false };
const listeners = new Set<() => void>();
let installEvent: BeforeInstallPromptEvent | null = null;
let reloading = false;

function setState(patch: Partial<PwaState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

/** アプリを開いたときに 1 回だけ呼ぶ（src/main.tsx） */
export function setupPwa() {
  if (IN_DISCORD) return;
  window.addEventListener("beforeinstallprompt", (e) => {
    // スマホの Chrome が画面の下に出す案内を止め、ヘルプの中からだけ出す（遊んでいる途中に出さないため）
    e.preventDefault();
    installEvent = e as BeforeInstallPromptEvent;
    setState({ canInstall: true });
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    setState({ canInstall: false });
  });
  if (import.meta.env.DEV || !("serviceWorker" in navigator)) return;
  void import("virtual:pwa-register").then(({ registerSW }) => {
    registerSW({
      onNeedRefresh: () => setState({ needRefresh: true }),
      // 新しい Service Worker に切り替わったら読み込み直す（ほかのタブで「更新」を押したときも）。
      // applyUpdate からも読み込み直すので、2 回読み込み直さないよう reload を通す
      onNeedReload: reload,
      onRegisteredSW: (_url, registration) => {
        if (!registration) return;
        // SPA は画面を移っても読み込み直さないので、ときどきと、アプリに戻ってきたときに、新しいバージョンを確かめる
        const check = () => {
          if (navigator.onLine) registration.update().catch(() => {});
        };
        window.setInterval(check, UPDATE_CHECK_INTERVAL_MS);
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") check();
        });
      },
    });
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** PWA のいまの状態（新しいバージョンがあるか・「アプリとして追加」を出せるか） */
export function usePwa(): PwaState {
  return useSyncExternalStore(subscribe, () => state);
}

function reload() {
  if (reloading) return;
  reloading = true;
  window.location.reload();
}

/**
 * 新しいバージョンに切り替える（待っている Service Worker を動かしてから、画面を読み込み直す）。
 * 画面が Service Worker を通さずに開かれたとき（初めて開いたとき・Ctrl+Shift+R で開き直したとき）は、
 * 新しい Service Worker は待たずにすぐ動き出し、切り替わったという知らせ（controllerchange）もこの画面には来ない。
 * どちらのときも読み込み直すよう、知らせは待たず、Service Worker の状態を見る
 */
export function applyUpdate() {
  void (async () => {
    const registration =
      "serviceWorker" in navigator
        ? await navigator.serviceWorker.getRegistration()
        : undefined;
    const waiting = registration?.waiting;
    if (!waiting) {
      // 新しい Service Worker はもう動いているので、読み込み直せば新しいバージョンになる
      reload();
      return;
    }
    waiting.addEventListener("statechange", () => {
      if (waiting.state === "activated" || waiting.state === "redundant") {
        reload();
      }
    });
    // 切り替わらなくても、押して何も起きないことはないようにする
    window.setTimeout(reload, UPDATE_RELOAD_TIMEOUT_MS);
    // 待っている Service Worker に、すぐ動き出すよう頼む（sw.js は vite-plugin-pwa が作り、このメッセージを受け取る）
    waiting.postMessage({ type: "SKIP_WAITING" });
  })();
}

/** 「アプリとして追加」のブラウザの画面を出す。追加したら true */
export async function promptInstall(): Promise<boolean> {
  const event = installEvent;
  if (!event) return false;
  // 同じイベントは 1 回しか使えない
  installEvent = null;
  setState({ canInstall: false });
  await event.prompt();
  return (await event.userChoice).outcome === "accepted";
}

/** ホーム画面に追加したアプリとして開いているか（アドレスバーなしの画面） */
export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iPhone の Safari だけにある
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone・iPad か（「アプリとして追加」のイベントがなく、共有メニューから追加する） */
export function isIos(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    // iPad の Safari は、PC の Mac と同じ名前を名乗るので、タッチできるかで見分ける
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** インターネットにつながっているか（ブラウザがそう判断しているか） */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine);
}
