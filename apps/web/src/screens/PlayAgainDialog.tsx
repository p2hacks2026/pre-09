import {
  PROMPT_MAX_LENGTH,
  type PromptStyle,
  PromptStyleSchema,
} from "@repo/shared";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { isOverLimit } from "../form/LimitedTextarea";
import { PromptInput } from "../form/PromptInput";
import { Modal } from "../layout/Modal";
import { PROMPT_STYLE_LABEL } from "../modes";
import "./PlayAgainDialog.css";

/** 「もう一度」でホストが選んだ、次のゲームのお題の出し方とお題（サーバーに送る playAgain の中身） */
export type PlayAgainChoice = { promptStyle: PromptStyle; prompt?: string };

type Props = {
  open: boolean;
  onClose: () => void;
  /** いまのゲームのお題（結果ではもう全員に見えている） */
  prompt: string | null;
  /** いまのお題の出し方 */
  promptStyle: PromptStyle;
  connected: boolean;
  onStart: (choice: PlayAgainChoice) => void;
};

/**
 * ホストが結果画面の「もう一度」を押したときのポップアップ（#150・#178）。
 * 待機画面と同じ 3 つ並びのボタン（なし・ランダム・ホストが決める）で、次のゲームのお題の出し方を選ぶ。
 * はじめは、いまの出し方を選んでおく。「ホストが決める」の入力欄には、いまのお題を入れておき、
 * そのまま始めれば同じお題、書き換えれば新しいお題になる。選んだ出し方は、次のゲームからの出し方になる（サーバーが変える）。
 * 空のお題では始められない（サーバーでも確かめる）。閉じたら何も送らない。
 * 選んだものと入れたお題は、閉じても残し、もう一度開いたときにそのまま出す（結果の画面を離れたら消える）
 */
export function PlayAgainDialog({
  open,
  onClose,
  prompt,
  promptStyle,
  connected,
  onStart,
}: Props) {
  // 閉じても消さないよう、中身（PlayAgainForm）ではなくここに持つ。
  // 触るまでは null にし、いまの出し方・お題を使う（部屋の状態が届く前に作られても、届いたものを使うため）
  const [style, setStyle] = useState<PromptStyle | null>(null);
  const [text, setText] = useState<string | null>(null);
  const currentText = promptStyle === "host" ? (prompt ?? "") : "";
  return (
    <Modal open={open} onClose={onClose} title="もう一度">
      {/* 閉じたら中身を消す（選んだものと入れたお題は上で持っているので残る） */}
      {open && (
        <PlayAgainForm
          prompt={prompt}
          promptStyle={promptStyle}
          connected={connected}
          onStart={onStart}
          style={style ?? promptStyle}
          onStyleChange={setStyle}
          text={text ?? currentText}
          onTextChange={setText}
        />
      )}
    </Modal>
  );
}

type FormProps = Omit<Props, "open" | "onClose"> & {
  /** 選んでいる出し方 */
  style: PromptStyle;
  onStyleChange: (style: PromptStyle) => void;
  /** 入れたお題 */
  text: string;
  onTextChange: (text: string) => void;
};

function PlayAgainForm({
  prompt,
  promptStyle,
  connected,
  onStart,
  style,
  onStyleChange,
  text,
  onTextChange,
}: FormProps) {
  // 押したら、次のゲームに進む（この画面が消える）まで押せなくする（2 回送らないように）
  const [sent, setSent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const writing = style === "host";
  // 「ホストが決める」をあとから選んだときだけ、入力欄にフォーカスを移す（開いたときは移さない）
  const [focusInput, setFocusInput] = useState(false);

  useEffect(() => {
    if (writing && focusInput) inputRef.current?.focus();
  }, [writing, focusInput]);

  const trimmed = text.trim();
  const problem = !writing
    ? null
    : isOverLimit(trimmed, PROMPT_MAX_LENGTH)
      ? `お題を ${PROMPT_MAX_LENGTH} 文字までにしてください`
      : trimmed === ""
        ? "お題を入れてください"
        : null;

  // 「なし」「ランダム」で、入力欄の代わりに出す 1 行
  const styleNote =
    style === "none"
      ? "お題なし！好きな写真を選ぼう！"
      : promptStyle === "random"
        ? "別のお題をランダムに選び直します"
        : "お題をランダムに選びます";
  // 「ホストが決める」で、入力欄の下に出す 1 行。押せない理由がなければ、何が起きるかを出す
  const writeNote =
    problem ??
    (promptStyle === "host" && trimmed === prompt
      ? "いまと同じお題で続けます"
      : "このお題で始めます");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (problem || sent || !connected) return;
    setSent(true);
    onStart(
      writing
        ? { promptStyle: "host", prompt: trimmed }
        : { promptStyle: style },
    );
  };

  return (
    <form className="modal-form" onSubmit={submit}>
      <fieldset className="again-choices">
        <legend className="again-lead">次のゲームのお題はどうしますか？</legend>
        <div className="segmented again-segmented">
          {PromptStyleSchema.options.map((s) => (
            <label key={s}>
              <input
                type="radio"
                name="again-prompt-style"
                checked={style === s}
                onChange={() => {
                  onStyleChange(s);
                  setFocusInput(true);
                }}
              />
              {PROMPT_STYLE_LABEL[s]}
            </label>
          ))}
        </div>
      </fieldset>
      {/* 出し方が変わっても、高さを変えない（入力欄の高さと、その下の 1 行ぶんを取っておく） */}
      <div className="again-body">
        {writing ? (
          <PromptInput
            inputRef={inputRef}
            value={text}
            onChange={onTextChange}
            placeholder="お題を入れてください"
          />
        ) : (
          <p className="again-note">{styleNote}</p>
        )}
      </div>
      {/* 空のときは補足の色、上限を超えたときはエラーの色にする */}
      <p
        className={`again-hint ${problem && trimmed !== "" ? "error" : "hint"}`}
        role="status"
      >
        {writing ? writeNote : ""}
      </p>
      <button
        type="submit"
        className="btn modal-submit"
        disabled={!connected || sent || problem !== null}
      >
        はじめる
      </button>
    </form>
  );
}
