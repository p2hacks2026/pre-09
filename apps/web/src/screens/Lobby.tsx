import { type Mode, ROOM_CAPACITY } from "@repo/shared";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Screen } from "../layout/Screen";
import { MODE_INFO, shiftMode } from "../modes";
import { formatRoomId, type Room } from "../room";

type Props = {
  room: Room;
  onStart: () => void;
};

type Member = { name: string; isHost: boolean; isMe: boolean };

/** ホストを一番上にし、そのあとは入った順のまま並べる */
const hostFirst = (members: Member[]) =>
  [...members].sort((a, b) => Number(b.isHost) - Number(a.isHost));

/**
 * 待機（lobby）。PC・横向きのタブレットでは左右 6:4 に分け、左にルーム ID とモード、右に参加者を出す。
 * 縦向きのタブレットとスマホでは、ルーム ID → モード → 参加者の順に縦に並べる
 */
export function Lobby({ room, onStart }: Props) {
  // 仮: モードと参加者は、まだサーバーとやりとりしていない（#37・#38）。
  // いまはモードは自分の画面の中だけで切り替わり、参加者は自分だけを出す
  const [mode, setMode] = useState<Mode>("casual");
  const info = MODE_INFO[mode];
  const members = hostFirst([
    { name: room.playerName, isHost: room.isHost, isMe: true },
  ]);
  const slots = Array.from({ length: ROOM_CAPACITY }, (_, i) => members[i]);

  return (
    <Screen
      actionsAlign="center"
      actions={
        room.isHost ? (
          <button type="button" className="btn" onClick={onStart}>
            はじめる
          </button>
        ) : (
          <button type="button" className="btn" disabled>
            ホストが始めるのを待っています
          </button>
        )
      }
    >
      <div className="lobby">
        <section className="card lobby-room">
          <div className="hint">ルーム ID</div>
          {/* 口で伝えるためのもの。コピーボタンや共有ボタンは作らない（CLAUDE.md の判断の基準） */}
          <div className="room-code">{formatRoomId(room.roomId)}</div>
          <p className="hint">
            {room.isHost
              ? "このルーム ID を、一緒に遊ぶ人に口で伝えてください。"
              : "まだ来ていない人には、このルーム ID を口で伝えてください。"}
          </p>
        </section>

        <section className="card lobby-mode" aria-labelledby="mode-title">
          <h2 id="mode-title" className="card-title">
            モード{" "}
            {!room.isHost && (
              <span className="count">（ホストが選びます）</span>
            )}
          </h2>
          <div className="mode-switch">
            <button
              type="button"
              className="icon-button"
              aria-label="前のモード"
              disabled={!room.isHost}
              onClick={() => setMode((m) => shiftMode(m, -1))}
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <div className="mode-name" aria-live="polite">
              {info.label}
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="次のモード"
              disabled={!room.isHost}
              onClick={() => setMode((m) => shiftMode(m, 1))}
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
          {/* 説明の長さが変わっても、枠の高さは変えない */}
          <p className="mode-description">{info.description}</p>
        </section>

        <section className="card lobby-members" aria-labelledby="members-title">
          <h2 id="members-title" className="card-title">
            参加者{" "}
            <span className="count">
              {members.length} / {ROOM_CAPACITY} 人
            </span>
          </h2>
          {/* 最大の人数ぶんの枠を、いつも同じ大きさで出す。空いている枠は「待機中」 */}
          <ol className="members">
            {slots.map((m, i) =>
              m ? (
                // 並びは入った順で、名前が同じ人もいるので位置を key にする
                // biome-ignore lint/suspicious/noArrayIndexKey: 枠の位置そのものが key
                <li key={i} className="member">
                  <span className="avatar" aria-hidden="true">
                    {m.name.slice(0, 1)}
                  </span>
                  <span className="member-name">{m.name}</span>
                  {m.isHost && <span className="badge">ホスト</span>}
                  {m.isMe && <span className="badge muted">あなた</span>}
                </li>
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: 枠の位置そのものが key
                <li key={i} className="member empty">
                  待機中…
                </li>
              ),
            )}
          </ol>
        </section>
      </div>
    </Screen>
  );
}
