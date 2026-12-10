import {
  PROMPT_MAX_LENGTH,
  type PromptStyle,
  PromptStyleSchema,
} from "@repo/shared";
import recommendBubble from "../../assets/recommend-bubble.svg";
import { isOverLimit } from "../../form/LimitedTextarea";
import { PROMPT_STYLE_LABEL } from "../../modes";

type PromptStyleFieldProps = {
  style: PromptStyle;
  /** いまのモードのはじめの出し方。このボタンの上に「オススメ！」の吹き出しを出す（ホストがほかを選んでも動かさない） */
  recommended: PromptStyle;
  isHost: boolean;
  /** ホストが書いているお題（手元の文） */
  text: string;
  onChangeStyle: (style: PromptStyle) => void;
  onChangeText: (text: string) => void;
};

/**
 * お題の出し方の切り替え（なし・ランダム・ホストが決める）と、その下の 1 行。
 * ホスト以外は切り替えを押せず、いまの出し方が見えるだけ。ホストが書いたお題は、ホストにしか出さない。
 * 下の 1 行は、出し方が変わっても高さを変えない
 */
export function PromptStyleField({
  style,
  recommended,
  isHost,
  text,
  onChangeStyle,
  onChangeText,
}: PromptStyleFieldProps) {
  const over = isOverLimit(text.trim(), PROMPT_MAX_LENGTH);
  return (
    <div className="lobby-prompt">
      <div className="lobby-prompt-head">
        <span id="prompt-style-title" className="lobby-prompt-title">
          お題
        </span>
        <fieldset
          className="segmented"
          aria-labelledby="prompt-style-title"
          disabled={!isHost}
        >
          {PromptStyleSchema.options.map((s) => (
            // 吹き出しは label のとなりに置く（選んでいるボタンにマウスを乗せたときの filter が、吹き出しにかからないように）
            <span key={s} className="segmented-item">
              <label>
                <input
                  type="radio"
                  name="prompt-style"
                  checked={style === s}
                  onChange={() => onChangeStyle(s)}
                />
                {PROMPT_STYLE_LABEL[s]}
                {/* 吹き出しは読み上げないので、どれがオススメかは文で伝える */}
                {s === recommended && (
                  <span className="visually-hidden">（オススメ）</span>
                )}
              </label>
              {s === recommended && (
                // モードが変わって別のボタンに移ると作り直されるので、そのたびにふわっと出る
                <span className="recommend-bubble appear" aria-hidden="true">
                  <img src={recommendBubble} alt="" />
                  <span className="recommend-bubble-text">オススメ！</span>
                </span>
              )}
            </span>
          ))}
        </fieldset>
      </div>
      <div className="lobby-prompt-body">
        {style === "host" && isHost ? (
          <div className="prompt-input">
            <input
              type="text"
              aria-label="お題"
              aria-describedby="prompt-count"
              aria-invalid={over}
              placeholder="お題を入れてください"
              // 上限を超えても少しは打てるようにし、日本語入力の変換中に文字が消えないようにする（LimitedTextarea と同じ）
              maxLength={PROMPT_MAX_LENGTH + 15}
              value={text}
              onChange={(e) => onChangeText(e.target.value)}
            />
            <span
              id="prompt-count"
              className={`char-count${over ? " over" : ""}`}
            >
              {text.trim().length} / {PROMPT_MAX_LENGTH}
            </span>
          </div>
        ) : (
          <p className="lobby-prompt-note">
            {style === "host"
              ? "ホストがお題を決めます。はじめると出ます。"
              : style === "random"
                ? "お題をランダムに選びます"
                : "お題はなし！好きな写真を選ぼう！"}
          </p>
        )}
      </div>
    </div>
  );
}
