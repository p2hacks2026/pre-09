import {
  type Mode,
  type Player,
  ROOM_CAPACITY,
  type RoomState,
} from "@repo/shared";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Screen } from "../layout/Screen";
import { MODE_INFO, shiftMode } from "../modes";
import { formatRoomId, type Room } from "../room";

type Props = {
  room: Room;
  /** サーバーから届いた部屋の状態。つながるまでは null */
  roomState: RoomState | null;
  /** いまサーバーとつながっているか */
  connected: boolean;
  onStart: () => void;
};

/** ホストを一番上にし、そのあとは入った順のまま並べる */
const hostFirst = (players: Player[]) =>
  [...players].sort((a, b) => Number(b.isHost) - Number(a.isHost));

/**
 * 待機（lobby）。PC・横向きのタブレットでは左右 6:4 に分け、左にルーム ID とモード、右に参加者を出す。
 * 縦向きのタブレットとスマホでは、ルーム ID → モード → 参加者の順に縦に並べる
 */
export function Lobby({ room, roomState, connected, onStart }: Props) {
  // 仮: モードは、まだサーバーとやりとりしていない（#38）。いまは自分の画面の中だけで切り替わる
  const [mode, setMode] = useState<Mode>("casual");
  const info = MODE_INFO[mode];
  const members = hostFirst(roomState?.players ?? []);
  const isHost = members.some((m) => m.id === room.playerId && m.isHost);
  const slots = Array.from({ length: ROOM_CAPACITY }, (_, i) => members[i]);

  return (
    <Screen
      actionsAlign="center"
      actions={
        isHost ? (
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
            {isHost
              ? "このルーム ID を、一緒に遊ぶ人に口で伝えてください。"
              : "まだ来ていない人には、このルーム ID を口で伝えてください。"}
          </p>
        </section>

        <section className="card lobby-mode" aria-labelledby="mode-title">
          <h2 id="mode-title" className="card-title">
            モード{" "}
            {!isHost && <span className="count">（ホストが選びます）</span>}
          </h2>
          <div className="mode-switch">
            <button
              type="button"
              className="icon-button"
              aria-label="前のモード"
              disabled={!isHost}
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
              disabled={!isHost}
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
            <span className="count" aria-live="polite">
              {connected
                ? `${members.length} / ${ROOM_CAPACITY} 人`
                : "つないでいます…"}
            </span>
          </h2>
          {/* 最大の人数ぶんの枠を、いつも同じ大きさで出す。空いている枠は「待機中」 */}
          <ol className="members">
            {slots.map((m, i) =>
              m ? (
                // 空いている枠と同じく、枠の位置を key にする
                // biome-ignore lint/suspicious/noArrayIndexKey: 枠の位置そのものが key
                <li key={i} className="member">
                  <span className="avatar" aria-hidden="true">
                    {m.name.slice(0, 1)}
                  </span>
                  <span className="member-name">{m.name}</span>
                  {m.isHost && <span className="badge">ホスト</span>}
                  {m.id === room.playerId && (
                    <span className="badge muted">あなた</span>
                  )}
                  {!m.connected && <span className="badge muted">切断中</span>}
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
