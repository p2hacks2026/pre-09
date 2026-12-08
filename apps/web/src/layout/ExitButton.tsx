import { useRef } from "react";

type Props = {
  onExit: () => void;
};

/**
 * 退出ボタン（アイコンと、その真下に「退出」）。押すと確認のポップアップを出す。
 * ポップアップはブラウザ標準の confirm() ではなく、<dialog> を自分たちの見た目で出す
 */
export function ExitButton({ onExit }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        className="exit-button"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* 扉と、外に向かう矢印 */}
          <path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8" />
          <path d="M10 12h10" />
          <path d="M17 8l4 4-4 4" />
        </svg>
        <span>退出</span>
      </button>
      {/* Esc キーでも閉じる（<dialog> の標準の動き） */}
      <dialog
        ref={dialogRef}
        className="confirm-dialog"
        aria-labelledby="exit-title"
      >
        <h2 id="exit-title" className="confirm-title">
          ルームから退出しますか？
        </h2>
        <p className="confirm-text">
          もう一度入るときは、ルーム ID を入れ直してください。
        </p>
        <div className="confirm-actions">
          <button type="button" className="btn ghost" onClick={close}>
            キャンセル
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              close();
              onExit();
            }}
          >
            退出する
          </button>
        </div>
      </dialog>
    </>
  );
}
