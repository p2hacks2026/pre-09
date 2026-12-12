import { useEffect, useRef } from "react";
import "../layout/Modal.css";

/** 「ゲームがおわりました」の本文。Discord で、入り直しのボタンと一緒に出すお知らせにも使う */
export const GAME_OVER_TEXT =
  "ほかの人がみんな退出したので、ゲームを終了しました。";

type Props = {
  /** 「トップに戻る」を押したとき（Esc キーも同じ） */
  onClose: () => void;
};

/**
 * ゲームの途中（投稿・コメント・ひっくり返し）で、ほかの人がみんな退出して自分だけになったときのポップアップ。
 * サーバーはもう部屋を閉じているので、ボタンは「トップに戻る」だけにする。
 * 外側（暗くしたところ）を押しても閉じない（読む前に消えないように）
 */
export function GameOverDialog({ onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="game-over-title"
      aria-describedby="game-over-text"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="game-over-title" className="confirm-title">
        ゲームがおわりました
      </h2>
      <p id="game-over-text" className="confirm-text">
        {GAME_OVER_TEXT}
      </p>
      <div className="confirm-actions">
        <button type="button" className="btn" onClick={onClose}>
          トップに戻る
        </button>
      </div>
    </dialog>
  );
}
