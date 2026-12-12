import { PROMPT_MAX_LENGTH, type PromptStyle } from "@repo/shared";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { isOverLimit } from "../form/LimitedTextarea";
import { PromptInput } from "../form/PromptInput";
import { Modal } from "../layout/Modal";
import "./PlayAgainDialog.css";

/** 「もう一度」でホストが選んだ、次のゲームのお題の出し方とお題（サーバーに送る playAgain の中身） */
export type PlayAgainChoice = { promptStyle?: PromptStyle; prompt?: string };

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

/** 選べるもの。keep はいまの出し方で続ける。write は「ホストが決める」でお題を書く */
type Choice = "keep" | "random" | "none" | "write";

/**
 * ホストが結果画面の「もう一度」を押したときのポップアップ（#150・#178）。
 * いまの出し方で続けるか、ほかの出し方に変えるかを選ぶ。一番上がいまの出し方で続けるもの、一番下がお題を書くもの。
 * - なし: お題なしで続ける / ランダムに選ぶ / お題を決める
 * - ランダム: ランダムで続ける / お題なしにする / お題を決める
 * - ホストが決める: 同じお題で続ける / ランダムに選ぶ / お題なしにする / お題を変える
 * 選んだ出し方は、次のゲームからの出し方になる（サーバーが変える）。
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
  // 閉じても消さないよう、中身（PlayAgainForm）ではなくここに持つ
  const [choice, setChoice] = useState<Choice>("keep");
  const [text, setText] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="もう一度">
      {/* 閉じたら中身を消す（選んだものと入れたお題は上で持っているので残る） */}
      {open && (
        <PlayAgainForm
          prompt={prompt}
          promptStyle={promptStyle}
          connected={connected}
          onStart={onStart}
          choice={choice}
          onChoiceChange={setChoice}
          text={text}
          onTextChange={setText}
        />
      )}
    </Modal>
  );
}

type FormProps = Omit<Props, "open" | "onClose"> & {
  choice: Choice;
  onChoiceChange: (choice: Choice) => void;
  /** 入れたお題 */
  text: string;
  onTextChange: (text: string) => void;
};

/** 選ぶ行の文。note は下に小さく出す補足 */
type Row = { choice: Choice; label: string; note?: string };

/** いまの出し方ごとの、選ぶ行（上から順に出す） */
function rowsFor(promptStyle: PromptStyle, prompt: string | null): Row[] {
  const random: Row = {
    choice: "random",
    label: "ランダムに選ぶ",
    note: "お題は始めるときに選びます",
  };
  const none: Row = { choice: "none", label: "お題なしにする" };
  switch (promptStyle) {
    case "none":
      return [
        { choice: "keep", label: "お題なしで続ける" },
        random,
        { choice: "write", label: "お題を決める" },
      ];
    case "random":
      return [
        {
          choice: "keep",
          label: "ランダムで続ける",
          note: "別のお題を選び直します",
        },
        none,
        { choice: "write", label: "お題を決める" },
      ];
    case "host":
      return [
        {
          choice: "keep",
          label: "同じお題で続ける",
          note: prompt ? `いまのお題: ${prompt}` : undefined,
        },
        random,
        none,
        { choice: "write", label: "お題を変える" },
      ];
  }
}

function PlayAgainForm({
  prompt,
  promptStyle,
  connected,
  onStart,
  choice,
  onChoiceChange: setChoice,
  text,
  onTextChange: setText,
}: FormProps) {
  // 押したら、次のゲームに進む（この画面が消える）まで押せなくする（2 回送らないように）
  const [sent, setSent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const writing = choice === "write";

  // お題を書くものを選んだら（選んだまま開き直したときも）、入力欄にフォーカスを移す。
  // 開いたときは、このあとで Modal の showModal() が × ボタンにフォーカスを移すので、1 コマ待ってから移す
  useEffect(() => {
    if (!writing) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [writing]);

  const trimmed = text.trim();
  const problem = !writing
    ? null
    : isOverLimit(trimmed, PROMPT_MAX_LENGTH)
      ? `お題を ${PROMPT_MAX_LENGTH} 文字までにしてください`
      : trimmed === ""
        ? "お題を入れてください"
        : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (problem || sent || !connected) return;
    setSent(true);
    onStart(
      choice === "keep"
        ? {}
        : choice === "write"
          ? { promptStyle: "host", prompt: trimmed }
          : { promptStyle: choice },
    );
  };

  return (
    <form className="modal-form" onSubmit={submit}>
      <fieldset className="again-choices">
        <legend className="again-lead">次のゲームのお題はどうしますか？</legend>
        {rowsFor(promptStyle, prompt).map((row) => (
          <label key={row.choice} className="again-choice">
            <input
              type="radio"
              name="again-prompt"
              checked={choice === row.choice}
              onChange={() => setChoice(row.choice)}
            />
            <span className="again-choice-text">
              {row.label}
              {row.note && (
                <span className="again-choice-note">{row.note}</span>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      {writing && (
        <PromptInput
          inputRef={inputRef}
          value={text}
          onChange={setText}
          placeholder={
            promptStyle === "host"
              ? "新しいお題を入れてください"
              : "お題を入れてください"
          }
        />
      )}
      {/* 押せない理由。空のときは補足の色、上限を超えたときはエラーの色にする */}
      {problem && (
        <p className={trimmed === "" ? "hint" : "error"} role="status">
          {problem}
        </p>
      )}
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
