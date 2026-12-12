import { useRef } from "react";
import "./LimitedTextarea.css";

/** 上限を超えて打てる文字数。超えた分は消さずに赤く出し、自分で削ってもらう */
export const OVERFLOW_ALLOWANCE = 15;

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** 送れる文字数の上限。これを超えると赤く出す（送るボタンを止めるのは使う側で、isOverLimit を使う） */
  maxLength: number;
  placeholder?: string;
  rows?: number;
};

/** 上限を超えているか。超えている間は、送るボタンを押せないようにする */
export const isOverLimit = (value: string, maxLength: number) =>
  value.length > maxLength;

/**
 * 文字数の上限がある入力欄。下に「12 / 30」のように文字数を出す。
 *
 * 上限を超えても、上限 + OVERFLOW_ALLOWANCE 文字までは打てる。超えた分は消さずに赤い背景で出し、
 * どこを削るか自分で選んでもらう（X の投稿欄と同じ形）。日本語入力の変換中に上限を超えても、打った文が消えない。
 *
 * textarea の中の一部の文字だけに色は付けられないので、同じ文字を並べた層（backdrop）を textarea の後ろに重ね、
 * 超えた部分にだけ背景色を付ける。textarea の背景は透明にして、後ろの層が見えるようにしている
 */
export function LimitedTextarea({
  id,
  value,
  onChange,
  maxLength,
  placeholder,
  rows = 2,
}: Props) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const counterId = `${id}-count`;
  const over = isOverLimit(value, maxLength);

  return (
    <>
      <div className="limited">
        <div className="limited-backdrop" ref={backdropRef} aria-hidden="true">
          {value.slice(0, maxLength)}
          {over && <mark>{value.slice(maxLength)}</mark>}
          {/* 最後が改行のとき、textarea と行の数をそろえるための 1 文字 */}{" "}
        </div>
        <textarea
          id={id}
          rows={rows}
          maxLength={maxLength + OVERFLOW_ALLOWANCE}
          placeholder={placeholder}
          value={value}
          aria-describedby={counterId}
          aria-invalid={over}
          onChange={(e) => onChange(e.target.value)}
          // 入力欄の中をスクロールしたら、後ろの層も同じだけずらす
          onScroll={(e) => {
            if (backdropRef.current) {
              backdropRef.current.scrollTop = e.currentTarget.scrollTop;
            }
          }}
        />
      </div>
      <p id={counterId} className={`char-count${over ? " over" : ""}`}>
        {over && <span>{maxLength} 文字までにしてください</span>}
        <span>
          {value.length} / {maxLength}
        </span>
      </p>
    </>
  );
}
