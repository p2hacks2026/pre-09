import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { useBackdropClose } from "./useBackdropClose";
import "./Modal.css";

type Props = {
  open: boolean;
  /**
   * × ボタン・Esc キー・外側を押して閉じたとき。
   * 渡さなければ、閉じられないポップアップにする（× ボタンを出さず、Esc キーや外側を押しても閉じない。
   * Discord の同意のポップアップのように、中のボタンを押すまで先に進めないとき）
   */
  onClose?: () => void;
  title: string;
  /** large: 長い文章を読むための大きなポップアップ（ライセンスなど）。中身は中でスクロールする */
  size?: "normal" | "large";
  children: ReactNode;
};

const doNothing = () => {};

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
  const backdrop = useBackdropClose(onClose ?? doNothing);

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
      // cancel と close は、中に重ねたポップアップ（同意の文のリンクから開いた利用規約など）のものも、
      // React の中では外のポップアップに伝わってくる。自分のものでなければ何もしない（外まで閉じないように）
      // 閉じられないポップアップでは、Esc キーで閉じないようにする
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        if (!onClose) e.preventDefault();
      }}
      // Esc キーで閉じたときも、開いているかどうかの状態をそろえる。
      // open が false になって自分から閉じたときにも close は届くので、そのときは何もしない
      // （すぐに別のポップアップを開いたとき、それまで閉じてしまわないように）
      onClose={(e) => {
        if (e.target !== e.currentTarget || !open) return;
        if (onClose) {
          onClose();
          return;
        }
        // 閉じられないポップアップが閉じてしまったとき（Esc キーを続けて押すと、ブラウザは preventDefault を無視して閉じることがある）は、開き直す
        e.currentTarget.showModal();
      }}
    >
      <div className="modal-head">
        <h2 id={titleId} className="modal-title">
          {title}
        </h2>
        {onClose && (
          <button
            type="button"
            className="modal-close"
            aria-label="閉じる"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      {children}
    </dialog>
  );
}
