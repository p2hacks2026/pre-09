import logo from "../assets/logo.webp";
import type { DiscordGateState } from "../discord";
import { Screen } from "../layout/Screen";
import "./Watching.css";

type Props = {
  gate: DiscordGateState;
  /** 「もう一度入る」 */
  onRetry: () => void;
};

/**
 * Discord の中で、部屋に入るまでの画面（Web 版のトップ画面の代わり）。
 * つないでいるあいだと、入れなかったとき（キックされた・つながらなかった など）に出す
 */
export function DiscordGate({ gate, onRetry }: Props) {
  return (
    <Screen
      actionsAlign="center"
      actions={
        gate.status === "failed" ? (
          <button type="button" className="btn" onClick={onRetry}>
            もう一度入る
          </button>
        ) : undefined
      }
    >
      <div className="discord-gate">
        <img src={logo} alt="ミカタ！" width={800} height={320} />
        {gate.status === "connecting" ? (
          <p className="lead" role="status">
            Discord とつないでいます…
          </p>
        ) : (
          <p className="error" role="alert">
            {gate.message}
          </p>
        )}
      </div>
    </Screen>
  );
}
