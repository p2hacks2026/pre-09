import { COMMENT_MAX_LENGTH } from "@repo/shared";
import { Lock } from "lucide-react";
import { useState } from "react";
import { isOverLimit, LimitedTextarea } from "../form/LimitedTextarea";
import { Screen } from "../layout/Screen";

type Props = {
  /** モードごとの問いかけの文 */
  question: string;
  onNext: () => void;
};

/** コメント（commenting）。中身は #41 で作る。いまは画面の枠だけ */
export function Commenting({ question, onNext }: Props) {
  const [comment, setComment] = useState("");

  return (
    <Screen
      actions={
        <button
          type="button"
          className="btn"
          onClick={onNext}
          disabled={isOverLimit(comment, COMMENT_MAX_LENGTH)}
        >
          次へ
        </button>
      }
    >
      <h1>{question}</h1>
      <div className="photo-placeholder">ほかの人の写真</div>
      <div>
        <label htmlFor="comment" className="field-label">
          この写真を見て思ったこと
        </label>
        <LimitedTextarea
          id="comment"
          maxLength={COMMENT_MAX_LENGTH}
          placeholder="思ったことを書こう"
          value={comment}
          onChange={setComment}
        />
        <p className="hint with-icon">
          <Lock size={14} aria-hidden="true" />
          全員が書き終えて開かれるまで、ほかの人には見えません
        </p>
      </div>
    </Screen>
  );
}
