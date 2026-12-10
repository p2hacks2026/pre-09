import { CustomPromptSchema } from "@repo/shared";
import { useEffect, useRef, useState } from "react";

/** お題を打つのが止まってから、サーバーに送るまでの時間 */
const CUSTOM_PROMPT_SEND_DELAY_MS = 500;

/**
 * ホストが書いているお題。手元の文を正にし、サーバーから届いた文で、打っている途中の文を上書きしない
 * （日本語入力の変換中に文字が消えないように）。サーバーの文を使うのは、はじめに出すときと、ホストを譲られたときだけ。
 * 打つのが止まってから送り、上限を超えている文は送らない。flush は送っていない文をすぐ送る（「はじめる」の前に使う）
 */
export function useCustomPromptDraft(
  serverText: string | null,
  isHost: boolean,
  onSend: (text: string) => void,
) {
  // null は、まだ手元で打っていない（サーバーの文を出す）
  const [draft, setDraft] = useState<string | null>(null);
  // ホストでなくなったら手元の文を捨て、次にホストになったらサーバーの文から始める
  const [wasHost, setWasHost] = useState(isHost);
  if (wasHost !== isHost) {
    setWasHost(isHost);
    setDraft(null);
  }

  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sendRef = useRef(onSend);
  sendRef.current = onSend;

  const flush = () => {
    clearTimeout(timer.current);
    if (pending.current !== null) sendRef.current(pending.current);
    pending.current = null;
  };

  // 画面を離れるときは、送らずに捨てる（ゲームを始めるときは、先に flush している）
  useEffect(() => () => clearTimeout(timer.current), []);

  // ホストを譲ったら、送っていない文は捨てる（ホストでなくなったあとに送ると、サーバーがエラーを返すため）
  useEffect(() => {
    if (isHost) return;
    clearTimeout(timer.current);
    pending.current = null;
  }, [isHost]);

  const change = (value: string) => {
    setDraft(value);
    clearTimeout(timer.current);
    const parsed = CustomPromptSchema.safeParse(value);
    pending.current = parsed.success ? parsed.data : null;
    if (pending.current !== null) {
      timer.current = setTimeout(flush, CUSTOM_PROMPT_SEND_DELAY_MS);
    }
  };

  return { text: draft ?? serverText ?? "", change, flush };
}
