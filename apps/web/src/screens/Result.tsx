import type { ClientMessage, PlayerId, RoomState } from "@repo/shared";
import { Avatar } from "../avatar/Avatar";
import { Screen } from "../layout/Screen";
import { Magnifier } from "../photo/Magnifier";
import { RoomPhoto } from "../photo/RoomPhoto";
import { useHiddenMagnifiers } from "../photo/useHiddenMagnifiers";
import type { Room } from "../room";
import { CommentCard } from "./CommentCard";
import "./Result.css";

type Props = {
  room: Room;
  roomState: RoomState | null;
  /** いまサーバーとつながっているか */
  connected: boolean;
  send: (message: ClientMessage) => void;
};

/**
 * 結果（result）。写真ごとに、撮った人・撮った理由・みんなのコメントを並べる。一覧なのでスクロールしてよい。
 * 下のボタンで、ホストが「ルームに戻る」（待機に戻る）か「もう一度」（同じ参加者・モードで投稿から）を選ぶ。
 * ほかの人はホストが選ぶのを待つ。
 * 視点カード（CLAUDE.md の「出てきた視点は、次に使える形で残す」）は、中身が決まってから作る（#66）
 */
export function Result({ room, roomState, connected, send }: Props) {
  const photos = roomState?.photos ?? [];
  // コメントのカードのボタンで隠した虫眼鏡
  const { hidden, toggle } = useHiddenMagnifiers();
  const playerOf = (id: PlayerId | null) => {
    const p = roomState?.players.find((p) => p.id === id);
    return {
      name: p?.name ?? "？",
      avatar: p?.avatar ?? 0,
      avatarUrl: p?.avatarUrl ?? null,
    };
  };
  const isHost =
    roomState?.players.some((p) => p.id === room.playerId && p.isHost) ?? false;

  return (
    <Screen
      actions={
        isHost ? (
          <>
            <button
              type="button"
              className="btn ghost"
              disabled={!connected}
              onClick={() => send({ type: "returnToLobby" })}
            >
              ルームに戻る
            </button>
            <button
              type="button"
              className="btn"
              disabled={!connected}
              onClick={() => send({ type: "playAgain" })}
            >
              もう一度
            </button>
          </>
        ) : (
          <button type="button" className="btn" disabled>
            ホストが選ぶのを待っています
          </button>
        )
      }
    >
      <h1>出てきた視点</h1>
      <p className="lead">みんなのミカタをふりかえってみよう！</p>
      {roomState?.watching && (
        <p className="hint">観戦中です。次のゲームから参加できます。</p>
      )}
      {photos.length === 0 && (
        <p className="placeholder">写真が出されませんでした。</p>
      )}
      {photos.map((photo, i) => {
        const author = playerOf(photo.authorId);
        return (
          <section key={photo.id} className="card result-item">
            <RoomPhoto
              room={room}
              postId={photo.id}
              alt={`${i + 1} 枚目の写真`}
              className="result"
            >
              {photo.comments.map(
                (c) =>
                  c.point &&
                  !hidden.has(c.id) && (
                    <Magnifier
                      key={c.id}
                      point={c.point}
                      avatar={playerOf(c.authorId).avatar}
                      avatarUrl={playerOf(c.authorId).avatarUrl}
                    />
                  ),
              )}
            </RoomPhoto>
            <div className="result-detail">
              <p className="result-author">
                <Avatar index={author.avatar} url={author.avatarUrl} />
                {photo.authorId === room.playerId
                  ? "あなたの写真"
                  : `${author.name}さんの写真`}
              </p>
              <p className="reason-box">
                <span className="reason-box-label">本人のコメント</span>
                {photo.reason}
              </p>
              {photo.comments.length === 0 ? (
                <p className="hint result-no-comments">
                  コメントはありませんでした。
                </p>
              ) : (
                <ul className="comments">
                  {photo.comments.map((c) => (
                    <li key={c.id}>
                      <CommentCard
                        {...playerOf(c.authorId)}
                        text={c.text}
                        pointed={c.point !== null}
                        magnifierVisible={!hidden.has(c.id)}
                        onToggleMagnifier={() => toggle(c.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </Screen>
  );
}
