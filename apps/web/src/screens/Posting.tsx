import { REASON_MAX_LENGTH } from "@repo/shared";
import { Lock } from "lucide-react";
import { useState } from "react";
import { isOverLimit, LimitedTextarea } from "../form/LimitedTextarea";
import { Screen } from "../layout/Screen";
import { PhotoPicker } from "../photo/PhotoPicker";
import type { ProcessedPhoto } from "../photo/processPhoto";

type Props = {
  /** 撮影のお題。お題なしなら null */
  prompt: string | null;
  onSubmit: () => void;
};

/** 投稿（posting）。写真 1 枚と「撮った理由」を出す。サーバーへの送信は #39・#41 で作る */
export function Posting({ prompt, onSubmit }: Props) {
  const [photo, setPhoto] = useState<ProcessedPhoto | null>(null);
  const [reason, setReason] = useState("");

  return (
    <Screen
      actions={
        <button
          type="button"
          className="btn"
          onClick={onSubmit}
          disabled={!photo || isOverLimit(reason, REASON_MAX_LENGTH)}
        >
          投稿する
        </button>
      }
    >
      <h1>写真と「撮った理由」を出そう</h1>
      {prompt && (
        <p className="posting-prompt">
          <span className="posting-prompt-label">お題</span>
          {prompt}
        </p>
      )}
      <PhotoPicker onChange={setPhoto} />
      <div>
        <label htmlFor="reason" className="field-label">
          撮った理由
        </label>
        <LimitedTextarea
          id="reason"
          maxLength={REASON_MAX_LENGTH}
          placeholder="例: アスファルトのすき間から咲いていて、たくましいと思ったから"
          value={reason}
          onChange={setReason}
        />
        <p className="hint with-icon">
          <Lock size={14} aria-hidden="true" />
          理由は、ひっくり返しまであなた以外には見えません
        </p>
      </div>
    </Screen>
  );
}
