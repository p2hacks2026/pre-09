import type { Phase } from "@repo/shared";
import type { ReactNode } from "react";
import logo from "../assets/logo.webp";
import { PHASE_LABELS, PHASES } from "../phases";
import { formatRoomId, isDiscordRoom, type Room } from "../room";
import "./Header.css";

type Props = {
  room: Room;
  phase: Phase;
  /** 左上に置くもの（待機画面の退出ボタンなど） */
  leading?: ReactNode;
  /** 右上に置くもの（Discord の待機画面のヘルプなど） */
  trailing?: ReactNode;
};

/** 進み具合のバーに出すフェーズ。待機（lobby）はゲームの前なので出さない */
const STEPS: readonly Phase[] = PHASES.filter((p) => p !== "lobby");

/**
 * 部屋に入っているあいだ、上に出すヘッダー。ルーム ID と、ゲーム中はいまのフェーズを出す。
 * Discord の部屋には、口で伝えるルーム ID がないので出さない
 */
export function Header({ room, phase, leading, trailing }: Props) {
  const current = STEPS.indexOf(phase);
  return (
    <header className="app-header">
      <div className="app-header-row">
        {leading}
        <img
          src={logo}
          alt="ミカタ！"
          className="logo"
          width={800}
          height={320}
        />
        {!isDiscordRoom(room) && (
          <span className="room-label">
            ルーム ID <b>{formatRoomId(room.roomId)}</b>
          </span>
        )}
        {trailing}
      </div>
      {phase !== "lobby" && (
        <ol className="steps" aria-label="フェーズ">
          {STEPS.map((p, i) => (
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
