import type { PlayerId, RoomState } from "@repo/shared";
import { Screen } from "../layout/Screen";
import { RoomPhoto } from "../photo/RoomPhoto";
import type { Room } from "../room";
import { CommentCard } from "./CommentCard";

type Props = {
  room: Room;
  roomState: RoomState | null;
  onFinish: () => void;
};

/**
 * 結果（result）。写真ごとに、撮った人・撮った理由・みんなのコメントを並べる。一覧なのでスクロールしてよい。
 * 視点カード（CLAUDE.md の「出てきた視点は、次に使える形で残す」）は、中身が決まってから作る（#66）
 */
export function Result({ room, roomState, onFinish }: Props) {
  const photos = roomState?.photos ?? [];
  const nameOf = (id: PlayerId | null) =>
    roomState?.players.find((p) => p.id === id)?.name ?? "？";

  return (
    <Screen
      actions={
        <button type="button" className="btn" onClick={onFinish}>
          トップに戻る
        </button>
      }
    >
      <h1>出てきた視点</h1>
      <p className="lead">
        一つの写真に、こんなにたくさんの見え方がありました。
      </p>
      {photos.length === 0 && (
        <p className="placeholder">写真が出されませんでした。</p>
      )}
      {photos.map((photo, i) => (
        <section key={photo.id} className="card result-item">
          <RoomPhoto
            room={room}
            postId={photo.id}
            alt={`${i + 1} 枚目の写真`}
            className="result"
          />
          <div className="result-detail">
            <p className="result-author">
              <span className="avatar" aria-hidden="true">
                {nameOf(photo.authorId).slice(0, 1)}
              </span>
              {photo.authorId === room.playerId
                ? "あなたの写真"
                : `${nameOf(photo.authorId)}さんの写真`}
            </p>
            <p className="reason-box">
              <span className="reason-box-label">撮った理由</span>
              {photo.reason}
            </p>
            {photo.comments.length === 0 ? (
              <p className="hint">コメントはありませんでした。</p>
            ) : (
              <ul className="comments">
                {photo.comments.map((c) => (
                  <li key={c.id}>
                    <CommentCard name={nameOf(c.authorId)} text={c.text} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
    </Screen>
  );
}
