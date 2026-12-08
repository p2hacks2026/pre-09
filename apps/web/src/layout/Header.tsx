import type { Phase } from "@repo/shared";
import { PHASE_LABELS, PHASES } from "../phases";
import { formatRoomId, type Room } from "../room";

type Props = {
  room: Room | null;
  phase: Phase;
};

/** 全画面で上に出すヘッダー。部屋に入っているときは、ルーム ID といまのフェーズを出す */
export function Header({ room, phase }: Props) {
  const current = PHASES.indexOf(phase);
  return (
    <header className="app-header">
      <div className="app-header-row">
        <span className="logo">ミカタ</span>
        {room && (
          <span className="room-label">
            ルーム ID <b>{formatRoomId(room.roomId)}</b>
          </span>
        )}
      </div>
      {room && (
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
      )}
    </header>
  );
}
