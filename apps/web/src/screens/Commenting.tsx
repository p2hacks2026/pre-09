import { COMMENT_MAX_LENGTH } from "@repo/shared";
import { Screen } from "../layout/Screen";

type Props = {
  onNext: () => void;
};

/** コメント（commenting）。中身は #41 で作る。いまは画面の枠だけ */
export function Commenting({ onNext }: Props) {
  return (
    <Screen
      actions={
        <button type="button" className="btn" onClick={onNext}>
          次へ
        </button>
      }
    >
      <h1>この写真を見て、思ったことは？</h1>
      <div className="photo-placeholder">ほかの人の写真</div>
      <div>
        <label htmlFor="comment" className="field-label">
          この写真を見て思ったこと
        </label>
        <textarea
          id="comment"
          rows={2}
          maxLength={COMMENT_MAX_LENGTH}
          placeholder={`思ったことを書こう（${COMMENT_MAX_LENGTH} 文字まで）`}
        />
        <p className="hint">
          🔒 全員が書き終えて開かれるまで、ほかの人には見えません
        </p>
      </div>
    </Screen>
  );
}
