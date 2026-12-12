import type { ClientMessage, PlayerId, RoomState } from "@repo/shared";
import type { ReactNode } from "react";
import { Avatar } from "../avatar/Avatar";
import { HoldButton } from "./HoldButton";
import "./ReadyActions.css";

type Props = {
  roomState: RoomState;
  me: PlayerId;
  /** いまサーバーとつながっているか */
  connected: boolean;
  send: (message: ClientMessage) => void;
  /** 何の準備かの説明。アイコンの上に出す */
  note?: string;
  /** ボタンの左に並べる、ほかのボタン */
  secondary?: ReactNode;
};

/**
 * みんなの「準備OK」を待つあいだの、下のボタンと、その上の参加者のアイコン（結果発表とふりかえり）。
 * まだ押していない人のアイコンは薄くする。つながっている人が全員押したら、サーバーが次に進める。
 * 押したかどうかはサーバーの状態（done）で決めるので、押したのに届かなかったときは、もう一度押せる。
 * ホストは、自分が押したあとなら、「待機中…」のボタンを 2 秒長押しして、そろうのを待たずに進められる
 */
export function ReadyActions({
  roomState,
  me,
  connected,
  send,
  note,
  secondary,
}: Props) {
  const { players, step } = roomState;
  // 観戦している人は players にいない
  const self = players.find((p) => p.id === me);
  const onReady = () => send({ type: "ready", step });
  return (
    <>
      <div className="ready-status">
        {note && <p className="ready-note">{note}</p>}
        <ul className="ready-players" aria-label="準備OKを押した人">
          {players.map((p) => {
            const label = `${p.name}（${p.done ? "準備OK" : p.connected ? "まだ" : "切断中"}）`;
            return (
              <li
                key={p.id}
                className={p.done ? "ready-player done" : "ready-player"}
                title={label}
              >
                <Avatar index={p.avatar} url={p.avatarUrl} size={32} />
                <span className="visually-hidden">{label}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {secondary}
      {self?.isHost && self.done ? (
        <HoldButton
          disabled={!connected}
          hint="長押しで待たずに進む"
          onHold={() => send({ type: "advance", step })}
        >
          待機中…
        </HoldButton>
      ) : (
        <button
          type="button"
          className="btn"
          onClick={onReady}
          disabled={!connected || !self || self.done}
        >
          {!self
            ? "みんなの準備を待っています"
            : self.done
              ? "待機中…"
              : "準備OK"}
        </button>
      )}
    </>
  );
}
