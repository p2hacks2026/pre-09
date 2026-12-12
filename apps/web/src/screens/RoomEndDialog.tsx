import { useEffect, useRef } from "react";
import "../layout/Modal.css";

/** 「ゲームがおわりました」の本文。Discord で、入り直しのボタンと一緒に出すお知らせにも使う */
export const GAME_OVER_TEXT =
  "ほかの人がみんな退出したので、ゲームを終了しました。";

/** 部屋から外されたときの本文。Discord で、入り直しのボタンと一緒に出すお知らせにも使う */
export const KICKED_TEXT = "ホストが、あなたを部屋から外しました。";

/** なぜ部屋を出ることになったか */
export type RoomEndKind = "gameOver" | "kicked";

const CONTENT: Record<RoomEndKind, { title: string; text: string }> = {
  gameOver: { title: "ゲームがおわりました", text: GAME_OVER_TEXT },
  kicked: { title: "部屋から外されました", text: KICKED_TEXT },
};

type Props = {
  kind: RoomEndKind;
  /** 「トップに戻る」を押したとき（Esc キーも同じ） */
  onClose: () => void;
};

/**
 * 部屋を出ることになったときに、トップ画面に戻る前に出すポップアップ。
 * - gameOver: ゲームの途中（投稿・コメント・結果発表）で、ほかの人がみんな退出して自分だけになったとき
 * - kicked: ホストに部屋から外されたとき（待機中も、ゲームの途中も）
 * サーバーはもう接続を閉じているので、ボタンは「トップに戻る」だけにする。
 * 外側（暗くしたところ）を押しても閉じない（読む前に消えないように）
 */
export function RoomEndDialog({ kind, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { title, text } = CONTENT[kind];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="room-end-title"
      aria-describedby="room-end-text"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="room-end-title" className="confirm-title">
        {title}
      </h2>
      <p id="room-end-text" className="confirm-text">
        {text}
      </p>
      <div className="confirm-actions">
        <button type="button" className="btn" onClick={onClose}>
          トップに戻る
        </button>
      </div>
    </dialog>
  );
}
