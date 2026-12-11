import { useState } from "react";
import { Modal } from "../layout/Modal";

type Props = {
  /** 終わっていない人がいるか。いれば、進める前に確かめる */
  someoneWorking: boolean;
  /** 確かめるときに出す、終わっていない人がどうなるかの説明 */
  confirmText: string;
  onAdvance: () => void;
};

/**
 * アイデアハックの投稿・コメントで、ホストだけに出す「待たずに次へ」。
 * 制限時間がないので、1 人が切断したり手が止まったりしても進められるようにする（CLAUDE.md の「フェーズの進め方」）
 */
export function HostSkipButton({
  someoneWorking,
  confirmText,
  onAdvance,
}: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => (someoneWorking ? setOpen(true) : onAdvance())}
      >
        待たずに次へ
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="待たずに次へ">
        <p className="confirm-text">
          まだ終わっていない人がいます。{confirmText}
        </p>
        <div className="confirm-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => setOpen(false)}
          >
            キャンセル
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setOpen(false);
              onAdvance();
            }}
          >
            次へ進む
          </button>
        </div>
      </Modal>
    </>
  );
}
