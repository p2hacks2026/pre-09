import type { Phase } from "@repo/shared";
import type { ReactNode } from "react";
import logo from "../assets/logo.webp";
import { PHASE_LABELS, PHASES } from "../phases";
import { formatRoomId, isDiscordRoom, ROOM_ID_MASK, type Room } from "../room";
import "./Header.css";

type Props = {
  room: Room;
  phase: Phase;
  /** ルーム ID を隠すか（待機画面の切り替えボタンと、設定の「プライバシーモード」） */
  roomIdHidden: boolean;
  /** 左上に置くもの（退出ボタンと、ゲームの途中のホストの中断ボタン） */
  leading?: ReactNode;
  /** 右上に置くもの（「設定」と、ゲーム中の「メンバー」、Discord の待機画面のヘルプ） */
  trailing?: ReactNode;
};

/** 進み具合のバーに出すフェーズ。待機（lobby）はゲームの前なので出さない */
const STEPS: readonly Phase[] = PHASES.filter((p) => p !== "lobby");

/**
 * 部屋に入っているあいだ、上に出すヘッダー。ルーム ID と、ゲーム中はいまのフェーズを出す。
 * ロゴは真ん中に置き、左に退出・中断、右にルーム ID・メンバー・設定を置く。
 * Discord の部屋には、人に教えるルーム ID がないので出さない
 */
export function Header({
  room,
  phase,
  roomIdHidden,
  leading,
  trailing,
}: Props) {
  const current = STEPS.indexOf(phase);
  const roomLabel = isDiscordRoom(room) ? null : (
    <>
      ルーム ID{" "}
      {roomIdHidden ? (
        <>
          <b aria-hidden="true">{ROOM_ID_MASK}</b>
          <span className="visually-hidden">非表示</span>
        </>
      ) : (
        <b>{formatRoomId(room.roomId)}</b>
      )}
    </>
  );
  return (
    <header className="app-header">
      <div className="app-header-row">
        <div className="app-header-start">{leading}</div>
        {/* スマホの幅では、右に入りきらないので、ルーム ID をロゴの真下に出す */}
        <div className="app-header-center">
          <img
            src={logo}
            alt="ミカタ！"
            className="logo"
            width={800}
            height={320}
          />
          {roomLabel && (
            <span className="room-label room-label-center">{roomLabel}</span>
          )}
        </div>
        <div className="app-header-end">
          {roomLabel && (
            <span className="room-label room-label-end">{roomLabel}</span>
          )}
          {trailing}
        </div>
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
