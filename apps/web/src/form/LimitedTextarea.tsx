import { useState } from "react";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** 入力できる文字数の上限 */
  maxLength: number;
  placeholder?: string;
  rows?: number;
};

/**
 * 文字数の上限がある入力欄。下に「12 / 30」のように文字数を出す。
 *
 * 日本語入力の変換中は、ブラウザが変換中の文字をそのまま表示するので、上限を超えて打てることがある
 * （変換中に値を書き換えると入力が壊れるので、止められない）。そこで、変換中に超えたら文字数を赤くして知らせ、
 * 変換を確定したら上限で切る。maxLength はブラウザによって確定時に切らないことがあるので、ここでも切る
 */
export function LimitedTextarea({
  id,
  value,
  onChange,
  maxLength,
  placeholder,
  rows = 2,
}: Props) {
  const [composing, setComposing] = useState(false);
  const counterId = `${id}-count`;
  const over = value.length > maxLength;

  return (
    <>
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        aria-describedby={counterId}
        onChange={(e) =>
          onChange(
            composing ? e.target.value : e.target.value.slice(0, maxLength),
          )
        }
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={(e) => {
          setComposing(false);
          onChange(e.currentTarget.value.slice(0, maxLength));
        }}
      />
      <p id={counterId} className={`char-count${over ? " over" : ""}`}>
        {over && (
          <span>{maxLength} 文字までです。確定すると、超えた分は消えます</span>
        )}
        <span>
          {value.length} / {maxLength}
        </span>
      </p>
    </>
  );
}
