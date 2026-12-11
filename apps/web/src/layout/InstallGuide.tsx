import { Share, SquarePlus } from "lucide-react";
import { useState } from "react";
import { isIos, promptInstall, usePwa } from "../pwa";
import "./InstallGuide.css";

// 「アプリとして追加」の案内。トップ画面のヘルプ（HelpMenu）の中からだけ出す（遊んでいる途中には出さない）。
// - Android・PC の Chrome / Edge: ブラウザの「アプリとして追加」の画面を出すボタン
// - iPhone・iPad: 共有メニューの「ホーム画面に追加」の手順（ボタンで追加する仕組みがないため）
// - ほかのブラウザ: ブラウザのメニューから追加してもらう

type Props = {
  /** ブラウザの「アプリとして追加」の画面を閉じたとき（追加してもしなくても）。案内も閉じる */
  onDone: () => void;
};

export function InstallGuide({ onDone }: Props) {
  const { canInstall } = usePwa();
  const [failed, setFailed] = useState(false);
  return (
    <div className="install-guide">
      <p>
        ホーム画面（PC
        ではアプリの一覧）に追加すると、アドレスバーのない画面で、すぐ開けるようになります。遊ぶときは、インターネットにつながっている必要があります。
      </p>
      {isIos() ? (
        <ol className="install-steps">
          <li>
            ブラウザの
            <Share
              size={16}
              className="install-inline-icon"
              aria-hidden="true"
            />
            （共有）を押します。見当たらないときは、「…」の中にあります
          </li>
          <li>
            「ホーム画面に追加」を選びます。見当たらないときは、下にずらすと出てきます
          </li>
          <li>「追加」を押します</li>
        </ol>
      ) : canInstall ? (
        <button
          type="button"
          className="btn install-button"
          onClick={() => {
            setFailed(false);
            promptInstall()
              .then(onDone)
              .catch(() => setFailed(true));
          }}
        >
          <SquarePlus size={20} aria-hidden="true" />
          アプリとして追加
        </button>
      ) : (
        <p className="hint install-manual">
          ブラウザのメニューから「アプリをインストール」または「ホーム画面に追加」を選んでください。ブラウザによっては、追加できないことがあります。
        </p>
      )}
      {failed && (
        <p className="error" role="alert">
          追加できませんでした。ブラウザのメニューから追加してください。
        </p>
      )}
    </div>
  );
}
