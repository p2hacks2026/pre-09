import { PROMPT_MAX_LENGTH } from "@repo/shared";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { isOverLimit } from "../form/LimitedTextarea";
import { PromptInput } from "../form/PromptInput";
import { Modal } from "../layout/Modal";
import "./PlayAgainDialog.css";

type Props = {
  open: boolean;
  onClose: () => void;
  /** いまのゲームのお題（結果ではもう全員に見えている） */
  prompt: string | null;
  connected: boolean;
  /** 始める。newPrompt は「お題を変える」を選んだときだけ（前後の空白は除いてある） */
  onStart: (newPrompt?: string) => void;
};

/**
 * 「ホストが決める」で、ホストが結果画面の「もう一度」を押したときのポップアップ（#150）。
 * 「同じお題で続ける」か「お題を変える」を選ぶ。お題を変えるときは、下の入力欄に新しいお題を入れる。
 * 空のお題では始められない（サーバーでも確かめる）。閉じたら何も送らない
 */
export function PlayAgainDialog({
  open,
  onClose,
  prompt,
  connected,
  onStart,
}: Props) {
  return (
    <Modal open={open} onClose={onClose} title="もう一度">
      {/* 閉じたら中身を消し、次に開いたときは「同じお題で続ける」から始める */}
      {open && (
        <PlayAgainForm
          prompt={prompt}
          connected={connected}
          onStart={onStart}
        />
      )}
    </Modal>
  );
}

type FormProps = Omit<Props, "open" | "onClose">;

function PlayAgainForm({ prompt, connected, onStart }: FormProps) {
  const [change, setChange] = useState(false);
  const [text, setText] = useState("");
  // 押したら、次のゲームに進む（この画面が消える）まで押せなくする（2 回送らないように）
  const [sent, setSent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // 「お題を変える」を選んだら、入力欄にフォーカスを移す
  useEffect(() => {
    if (change) inputRef.current?.focus();
  }, [change]);

  const trimmed = text.trim();
  const problem = !change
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
    onStart(change ? trimmed : undefined);
  };

  return (
    <form className="modal-form" onSubmit={submit}>
      <fieldset className="again-choices">
        <legend className="again-lead">次のゲームのお題はどうしますか？</legend>
        <label className="again-choice">
          <input
            type="radio"
            name="again-prompt"
            checked={!change}
            onChange={() => setChange(false)}
          />
          <span className="again-choice-text">
            同じお題で続ける
            {prompt && (
              <span className="again-choice-note">いまのお題: {prompt}</span>
            )}
          </span>
        </label>
        <label className="again-choice">
          <input
            type="radio"
            name="again-prompt"
            checked={change}
            onChange={() => setChange(true)}
          />
          <span className="again-choice-text">お題を変える</span>
        </label>
      </fieldset>
      {change && (
        <PromptInput
          inputRef={inputRef}
          value={text}
          onChange={setText}
          placeholder="新しいお題を入れてください"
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
