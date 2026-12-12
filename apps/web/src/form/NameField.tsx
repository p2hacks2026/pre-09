import { PLAYER_NAME_MAX_LENGTH } from "@repo/shared";
import { type RefObject, useRef } from "react";
import { isOverLimit, OVERFLOW_ALLOWANCE } from "./LimitedTextarea";
import "./NameField.css";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
};

/** 名前が上限を超えているか（前後の空白は数えない。サーバーと同じ） */
export const isNameOverLimit = (value: string) =>
  isOverLimit(value.trim(), PLAYER_NAME_MAX_LENGTH);

/**
 * 名前の入力欄（部屋の作成・参加と、待機画面の名前の変更で使う）。
 *
 * コメントの入力欄（LimitedTextarea）と同じく、上限を超えても少しは打てるようにし、超えた分は消さずに赤い背景で出す。
 * 日本語入力の変換中に上限を超えても、打った文が消えない。文字数は入力欄の右端の中に出す（PromptInput と同じ）。
 * 上限を超えているあいだ送るボタンを止めるのは使う側で、isNameOverLimit を使う
 */
export function NameField({ inputRef, value, onChange }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const countId = "player-name-count";
  const trimmed = value.trim();
  const over = isNameOverLimit(value);
  // 前の空白は数えないので、赤くするのは「前の空白 + 上限」より後ろから、後ろの空白の手前まで
  const start = value.length - value.trimStart().length;
  const limitEnd = start + PLAYER_NAME_MAX_LENGTH;
  const trimmedEnd = start + trimmed.length;

  // 入力欄の中が横にスクロールしたら、後ろの層も同じだけずらす
  const syncScroll = () => {
    const input = inputRef.current;
    if (input && backdropRef.current) {
      backdropRef.current.scrollLeft = input.scrollLeft;
    }
  };

  return (
    <div>
      <label htmlFor="player-name" className="field-label">
        あなたの名前
      </label>
      <div className="name-field">
        <div
          className="name-field-backdrop"
          ref={backdropRef}
          aria-hidden="true"
        >
          {over ? (
            <>
              {value.slice(0, limitEnd)}
              <mark>{value.slice(limitEnd, trimmedEnd)}</mark>
              {value.slice(trimmedEnd)}
            </>
          ) : (
            value
          )}
        </div>
        <input
          ref={inputRef}
          id="player-name"
          type="text"
          autoComplete="nickname"
          spellCheck={false}
          maxLength={PLAYER_NAME_MAX_LENGTH + OVERFLOW_ALLOWANCE}
          placeholder={`${PLAYER_NAME_MAX_LENGTH} 文字まで`}
          value={value}
          aria-describedby={countId}
          aria-invalid={over}
          onChange={(e) => {
            onChange(e.target.value);
            // 打ったあとのスクロールの位置は、描き直したあとで決まる
            requestAnimationFrame(syncScroll);
          }}
          onScroll={syncScroll}
          onSelect={syncScroll}
          onKeyUp={syncScroll}
        />
        <span id={countId} className={`char-count${over ? " over" : ""}`}>
          {trimmed.length} / {PLAYER_NAME_MAX_LENGTH}
        </span>
      </div>
      {over && (
        <p className="char-count over">
          {PLAYER_NAME_MAX_LENGTH} 文字までにしてください
        </p>
      )}
    </div>
  );
}
