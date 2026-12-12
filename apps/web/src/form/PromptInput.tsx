import { PROMPT_MAX_LENGTH } from "@repo/shared";
import { type Ref, useId } from "react";
import { isOverLimit } from "./LimitedTextarea";
import "./PromptInput.css";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  inputRef?: Ref<HTMLInputElement>;
};

/**
 * ホストが書くお題の入力欄（1 行）。文字数は入力欄の右端の中に出し、上限を超えたら赤くする。
 * 待機画面の「ホストが決める」と、結果画面の「もう一度」で「ホストが決める」を選んだときに使う。
 * 上限を超えたかどうか（送るボタンを止めるか）は、使う側で isOverLimit を使って決める
 */
export function PromptInput({ value, onChange, placeholder, inputRef }: Props) {
  const countId = useId();
  const over = isOverLimit(value.trim(), PROMPT_MAX_LENGTH);
  return (
    <div className="prompt-input">
      <input
        ref={inputRef}
        type="text"
        aria-label="お題"
        aria-describedby={countId}
        aria-invalid={over}
        placeholder={placeholder}
        // 上限を超えても少しは打てるようにし、日本語入力の変換中に文字が消えないようにする（LimitedTextarea と同じ）
        maxLength={PROMPT_MAX_LENGTH + 15}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <span id={countId} className={`char-count${over ? " over" : ""}`}>
        {value.trim().length} / {PROMPT_MAX_LENGTH}
      </span>
    </div>
  );
}
