import { LogOut } from "lucide-react";
import { useRef } from "react";
import { useBackdropClose } from "./useBackdropClose";
import "./Modal.css";
import "./ExitButton.css";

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
  const backdrop = useBackdropClose(close);

  return (
    <>
      <button
        type="button"
        className="exit-button"
        onClick={() => dialogRef.current?.showModal()}
      >
        <LogOut size={22} aria-hidden="true" />
        <span>退出</span>
      </button>
      {/* Esc キー（<dialog> の標準の動き）や、外側（暗くしたところ）を押しても閉じる */}
      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby="exit-title"
        {...backdrop}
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
