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
  /** お題の出し方が「なし」か。「お題なしで続ける」「お題を決める」の文にする */
  noPrompt: boolean;
  connected: boolean;
  /** 始める。newPrompt は「お題を変える」「お題を決める」を選んだときだけ（前後の空白は除いてある） */
  onStart: (newPrompt?: string) => void;
};

/**
 * ホストが結果画面の「もう一度」を押したときのポップアップ（#150・#178）。
 * 「ホストが決める」では「同じお題で続ける」か「お題を変える」を、「なし」では「お題なしで続ける」か「お題を決める」を選ぶ。
 * お題を変える・決めるときは、下の入力欄にお題を入れる（「なし」から決めたら、サーバーが出し方を「ホストが決める」に変える）。
 * 空のお題では始められない（サーバーでも確かめる）。閉じたら何も送らない。
 * 選んだものと入れたお題は、閉じても残し、もう一度開いたときにそのまま出す（結果の画面を離れたら消える）
 */
export function PlayAgainDialog({
  open,
  onClose,
  prompt,
  noPrompt,
  connected,
  onStart,
}: Props) {
  // 閉じても消さないよう、中身（PlayAgainForm）ではなくここに持つ
  const [change, setChange] = useState(false);
  const [text, setText] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="もう一度">
      {/* 閉じたら中身を消す（選んだものと入れたお題は上で持っているので残る） */}
      {open && (
        <PlayAgainForm
          prompt={prompt}
          noPrompt={noPrompt}
          connected={connected}
          onStart={onStart}
          change={change}
          onChangeChange={setChange}
          text={text}
          onTextChange={setText}
        />
      )}
    </Modal>
  );
}

type FormProps = Omit<Props, "open" | "onClose"> & {
  /** 「お題を変える」「お題を決める」を選んでいるか */
  change: boolean;
  onChangeChange: (change: boolean) => void;
  /** 入れたお題 */
  text: string;
  onTextChange: (text: string) => void;
};

function PlayAgainForm({
  prompt,
  noPrompt,
  connected,
  onStart,
  change,
  onChangeChange: setChange,
  text,
  onTextChange: setText,
}: FormProps) {
  // 押したら、次のゲームに進む（この画面が消える）まで押せなくする（2 回送らないように）
  const [sent, setSent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // 「お題を変える」を選んだら（選んだまま開き直したときも）、入力欄にフォーカスを移す。
  // 開いたときは、このあとで Modal の showModal() が × ボタンにフォーカスを移すので、1 コマ待ってから移す
  useEffect(() => {
    if (!change) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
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
            {noPrompt ? "お題なしで続ける" : "同じお題で続ける"}
            {!noPrompt && prompt && (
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
          <span className="again-choice-text">
            {noPrompt ? "お題を決める" : "お題を変える"}
          </span>
        </label>
      </fieldset>
      {change && (
        <PromptInput
          inputRef={inputRef}
          value={text}
          onChange={setText}
          placeholder={
            noPrompt ? "お題を入れてください" : "新しいお題を入れてください"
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
