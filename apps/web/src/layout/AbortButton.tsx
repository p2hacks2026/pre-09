import { Undo2 } from "lucide-react";
import { useRef } from "react";
import { useBackdropClose } from "./useBackdropClose";
import "./Modal.css";
import "./ExitButton.css";

type Props = {
  onAbort: () => void;
};

/**
 * ホストの「中断」ボタン（アイコンだけ）。ゲームの途中（投稿・コメント・結果発表）で、
 * まちがえて始めたときなどに、確かめてから全員を待機画面に戻す。見た目は退出ボタン（ExitButton）と同じ
 */
export function AbortButton({ onAbort }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();
  const backdrop = useBackdropClose(close);

  return (
    <>
      <button
        type="button"
        className="exit-button"
        aria-label="中断"
        title="中断"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Undo2 size={22} aria-hidden="true" />
      </button>
      {/* Esc キー（<dialog> の標準の動き）や、外側（暗くしたところ）を押しても閉じる */}
      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby="abort-title"
        {...backdrop}
      >
        <h2 id="abort-title" className="confirm-title">
          ゲームを中断しますか？
        </h2>
        <p className="confirm-text">
          全員が待機画面に戻り、モードを選び直せます。このゲームの写真とコメントは消えます。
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
              onAbort();
            }}
          >
            中断する
          </button>
        </div>
      </dialog>
    </>
  );
}
