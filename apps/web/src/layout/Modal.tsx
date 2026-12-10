import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { useBackdropClose } from "./useBackdropClose";
import "./Modal.css";

type Props = {
  open: boolean;
  /** × ボタン・Esc キー・外側を押して閉じたとき */
  onClose: () => void;
  title: string;
  /** large: 長い文章を読むための大きなポップアップ（ライセンスなど）。中身は中でスクロールする */
  size?: "normal" | "large";
  children: ReactNode;
};

/**
 * 画面の上に重ねて出すポップアップ（<dialog> を自分たちの見た目で出す）。
 * 開いたときは、入力欄ではなく × ボタンにフォーカスを置く。
 * スマホで、開いただけでキーボードが出てこないようにするため
 */
export function Modal({
  open,
  onClose,
  title,
  size = "normal",
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const backdrop = useBackdropClose(onClose);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // showModal() は、中で最初にフォーカスできるものにフォーカスを移す。
      // 見出しの横の × ボタンを入力欄より前に置いているので、入力欄にはフォーカスが行かない
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={size === "large" ? "modal large" : "modal"}
      aria-labelledby={titleId}
      // 外側（暗くしたところ）を押しても閉じる
      {...backdrop}
      // Esc キーで閉じたときも、開いているかどうかの状態をそろえる。
      // open が false になって自分から閉じたときにも close は届くので、そのときは何もしない
      // （すぐに別のポップアップを開いたとき、それまで閉じてしまわないように）
      onClose={() => {
        if (open) onClose();
      }}
    >
      <div className="modal-head">
        <h2 id={titleId} className="modal-title">
          {title}
        </h2>
        <button
          type="button"
          className="modal-close"
          aria-label="閉じる"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
