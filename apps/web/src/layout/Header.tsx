import type { Phase } from "@repo/shared";
import type { ReactNode } from "react";
import { PHASE_LABELS, PHASES } from "../phases";
import { formatRoomId, type Room } from "../room";

type Props = {
  room: Room;
  phase: Phase;
  /** 左上に置くもの（待機画面の退出ボタンなど） */
  leading?: ReactNode;
};

/** 部屋に入っているあいだ、上に出すヘッダー。ルーム ID といまのフェーズを出す */
export function Header({ room, phase, leading }: Props) {
  const current = PHASES.indexOf(phase);
  return (
    <header className="app-header">
      <div className="app-header-row">
        {leading}
        <span className="logo">ミカタ</span>
        <span className="room-label">
          ルーム ID <b>{formatRoomId(room.roomId)}</b>
        </span>
      </div>
      <ol className="steps" aria-label="フェーズ">
        {PHASES.map((p, i) => (
          <li
            key={p}
            className={i < current ? "done" : i === current ? "now" : ""}
            aria-current={i === current ? "step" : undefined}
          >
            {PHASE_LABELS[p]}
          </li>
        ))}
      </ol>
    </header>
  );
}
