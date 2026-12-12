import type { ClientMessage, Photo, PlayerId, RoomState } from "@repo/shared";
import { Download } from "lucide-react";
import { useState } from "react";
import { Avatar } from "../avatar/Avatar";
import {
  type CardPhoto,
  cardFilename,
  renderAllCardsImage,
  renderCardImage,
  saveImage,
} from "../card/viewpointCard";
import { Screen } from "../layout/Screen";
import { Magnifier } from "../photo/Magnifier";
import { loadRoomPhoto, RoomPhoto } from "../photo/RoomPhoto";
import { useHiddenMagnifiers } from "../photo/useHiddenMagnifiers";
import type { Room } from "../room";
import { CommentCard } from "./CommentCard";
import { PlayAgainDialog } from "./PlayAgainDialog";
import "./Result.css";
import { useResultChannelPost } from "./useResultChannelPost";

/** 保存する画像。写真の番号（photos の何番目か）か、全部まとめた画像 */
type SaveTarget = number | "all";

const SAVE_ERROR = "画像を作れませんでした。もう一度試してください。";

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
 * 写真ごとのカードの右下の「保存」で、そのカードを視点カードの画像にして保存する。
 * 上の「まとめて保存」で、全部のカードを並べた 1 枚の画像にして保存する（CLAUDE.md の「出てきた視点は、次に使える形で残す」）。
 * 目のボタンで隠した虫眼鏡は、画像にも描かない
 */
export function Result({ room, roomState, connected, send }: Props) {
  const photos = roomState?.photos ?? [];
  // コメントのカードのボタンで隠した虫眼鏡
  const { hidden, toggle } = useHiddenMagnifiers();
  const playerOf = (id: PlayerId | null) => {
    // 結果のあいだに抜けた人の写真とコメントも残るので、抜けた人からも探す
    const p = [
      ...(roomState?.players ?? []),
      ...(roomState?.leftPlayers ?? []),
    ].find((p) => p.id === id);
    return {
      name: p?.name ?? "？",
      avatar: p?.avatar ?? 0,
      avatarUrl: p?.avatarUrl ?? null,
    };
  };
  const isHost =
    roomState?.players.some((p) => p.id === room.playerId && p.isHost) ?? false;
  // Discord の部屋では、ホストの画面で写真に虫眼鏡を重ねた画像を作り、VC のチャットに送る
  useResultChannelPost(room, roomState, isHost);

  // 「ホストが決める」「なし」のときの「もう一度」のポップアップ（#150・#178）
  const [againOpen, setAgainOpen] = useState(false);
  const againAsks =
    roomState?.promptStyle === "host" || roomState?.promptStyle === "none";
  const playAgain = () => {
    // 「ホストが決める」なら同じお題で続けるかお題を変えるかを、「なし」ならお題なしで続けるかお題を決めるかを
    // 選んでもらう。「ランダム」は、すぐ始める
    if (againAsks) setAgainOpen(true);
    else send({ type: "playAgain" });
  };

  // 作っている画像と、作れなかった画像
  const [saving, setSaving] = useState<SaveTarget | null>(null);
  const [saveFailed, setSaveFailed] = useState<SaveTarget | null>(null);

  const cardPhoto = async (photo: Photo): Promise<CardPhoto> => ({
    photoUrl: await loadRoomPhoto(room, photo.id),
    author: playerOf(photo.authorId),
    reason: photo.reason ?? "",
    comments: photo.comments.map((c) => ({
      ...playerOf(c.authorId),
      text: c.text,
      point: c.point,
      showMagnifier: !hidden.has(c.id),
    })),
  });

  const save = async (target: SaveTarget) => {
    if (saving !== null) return;
    setSaving(target);
    setSaveFailed(null);
    const prompt = roomState?.prompt ?? null;
    const now = new Date();
    try {
      if (target === "all") {
        const cards = await Promise.all(photos.map(cardPhoto));
        saveImage(await renderAllCardsImage(cards, prompt), cardFilename(now));
      } else {
        const photo = photos[target];
        if (!photo) return;
        const blob = await renderCardImage(await cardPhoto(photo), prompt);
        saveImage(blob, cardFilename(now, target + 1));
      }
    } catch (e) {
      console.error("視点カードの画像を作れませんでした", e);
      setSaveFailed(target);
    } finally {
      setSaving(null);
    }
  };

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
              aria-haspopup={againAsks ? "dialog" : undefined}
              onClick={playAgain}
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
      <div className="result-head">
        <h1>出てきた視点</h1>
        {photos.length > 1 && (
          <button
            type="button"
            className="btn ghost small result-save"
            disabled={saving !== null}
            aria-label="全部の写真の視点カードを 1 枚の画像にして保存"
            onClick={() => void save("all")}
          >
            <Download size={16} aria-hidden="true" />
            {saving === "all" ? "作成中…" : "まとめて保存"}
          </button>
        )}
      </div>
      <p className="lead">みんなのミカタをふりかえってみよう！</p>
      {saveFailed === "all" && (
        <p className="error" role="alert">
          {SAVE_ERROR}
        </p>
      )}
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
              {saveFailed === i && (
                <p className="error" role="alert">
                  {SAVE_ERROR}
                </p>
              )}
              <button
                type="button"
                className={
                  // コメントを 2 列に並べるとき、数が奇数なら最後の行の右が空くので、そこに上げる
                  photo.comments.length % 2 === 1 && saveFailed !== i
                    ? "btn ghost small result-save result-save-card raise"
                    : "btn ghost small result-save result-save-card"
                }
                disabled={saving !== null}
                aria-label={`${i + 1} 枚目の写真の視点カードを画像にして保存`}
                onClick={() => void save(i)}
              >
                <Download size={16} aria-hidden="true" />
                {saving === i ? "作成中…" : "保存"}
              </button>
            </div>
          </section>
        );
      })}
      {isHost && (
        <PlayAgainDialog
          open={againOpen}
          onClose={() => setAgainOpen(false)}
          prompt={roomState?.prompt ?? null}
          noPrompt={roomState?.promptStyle === "none"}
          connected={connected}
          onStart={(newPrompt) =>
            send(
              newPrompt === undefined
                ? { type: "playAgain" }
                : { type: "playAgain", prompt: newPrompt },
            )
          }
        />
      )}
    </Screen>
  );
}
