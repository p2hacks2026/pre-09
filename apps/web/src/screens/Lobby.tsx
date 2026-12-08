import { Screen } from "../layout/Screen";
import { formatRoomId, type Room } from "../room";

type Props = {
  room: Room;
  onStart: () => void;
};

/** 待機（lobby）。ルーム ID を大きく出し、参加者が集まるのを待つ */
export function Lobby({ room, onStart }: Props) {
  return (
    <Screen
      actions={
        // 仮: 誰が「はじめる」を押せるかは未決（#36）。いまは全員に出す
        <button type="button" className="btn" onClick={onStart}>
          はじめる
        </button>
      }
    >
      <h1>部屋に集まろう</h1>
      <section className="card room-card">
        <div className="hint">ルーム ID</div>
        {/* 口で伝えるためのもの。コピーボタンや共有ボタンは作らない（CLAUDE.md の判断の基準） */}
        <div className="room-code">{formatRoomId(room.roomId)}</div>
        <p className="hint">
          {room.isCreator
            ? "このルーム ID を、一緒に遊ぶ人に口で伝えてください。"
            : "まだ来ていない人には、このルーム ID を口で伝えてください。"}
        </p>
      </section>
      <section className="card">
        <h2 className="card-title">参加者</h2>
        {/* 参加者の一覧は、参加者の見分け方ができてから作る（#37） */}
        <p className="placeholder">ここに参加者が並びます</p>
      </section>
    </Screen>
  );
}
