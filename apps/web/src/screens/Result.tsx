import {
  type ClientMessage,
  hasEnoughPlayers,
  type Photo,
  type PlayerId,
  type RoomState,
} from "@repo/shared";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useRef, useState } from "react";
import { Avatar } from "../avatar/Avatar";
import {
  type CardPhoto,
  cardFilename,
  renderAllCardsImage,
  renderCardImage,
  saveImage,
} from "../card/viewpointCard";
import { exclaimTint, mostExclaimed } from "../exclaim";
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
 * カジュアルでは、みんなのコメントを「！」の多い順に並べ（サーバーが並べて送る）、一番多いものをオレンジの枠にする。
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
  // 1 件のコメントに「！」をつけられる人の数（書いた本人を除く。抜けた人がつけた分も残るので、抜けた人も数える）
  const exclaimers =
    (roomState?.players.length ?? 0) + (roomState?.leftPlayers.length ?? 0) - 1;
  const isHost =
    roomState?.players.some((p) => p.id === room.playerId && p.isHost) ?? false;
  // Discord の部屋では、ホストの画面で写真に虫眼鏡を重ねた画像を作り、VC のチャットに送る
  useResultChannelPost(room, roomState, isHost);

  const enoughPlayers = hasEnoughPlayers(roomState?.players.length ?? 0);
  // 「もう一度」のポップアップ。次のゲームのお題の出し方を選んでもらう（#150・#178）
  const [againOpen, setAgainOpen] = useState(false);

  // PC の横に並べたカード。いまどのカードを見ているかは、スクロールの位置から決める
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const cardsOf = (track: HTMLDivElement) =>
    Array.from(track.children) as HTMLElement[];
  const onTrackScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    // まん中にいちばん近いカード（スマホでは横にスクロールしないので、いつも 0）
    const center = track.scrollLeft + track.clientWidth / 2;
    let nearest = 0;
    cardsOf(track).forEach((card, i) => {
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      const best = cardsOf(track)[nearest];
      if (best && d < Math.abs(best.offsetLeft + best.offsetWidth / 2 - center))
        nearest = i;
    });
    setCurrent(nearest);
  };
  const goTo = (i: number) => {
    const track = trackRef.current;
    const card = track && cardsOf(track)[i];
    if (!track || !card) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    track.scrollTo({
      left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  // 作っている画像と、作れなかった画像
  const [saving, setSaving] = useState<SaveTarget | null>(null);
  const [saveFailed, setSaveFailed] = useState<SaveTarget | null>(null);

  const cardPhoto = async (photo: Photo): Promise<CardPhoto> => {
    const top = mostExclaimed(photo.comments);
    return {
      photoUrl: await loadRoomPhoto(room, photo.id),
      author: playerOf(photo.authorId),
      reason: photo.reason ?? "",
      comments: photo.comments.map((c) => ({
        ...playerOf(c.authorId),
        text: c.text,
        point: c.point,
        showMagnifier: !hidden.has(c.id),
        exclamations: c.exclamations,
        tint: exclaimTint(c.exclamations ?? 0, exclaimers),
        top: top.has(c.id),
      })),
    };
  };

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
            {/* ほかの人が抜けて人数（切断中の人も数える）が足りなければ、「もう一度」は押せない。理由をボタンの中に出す */}
            {enoughPlayers ? (
              <button
                type="button"
                className="btn"
                disabled={!connected}
                aria-haspopup="dialog"
                onClick={() => setAgainOpen(true)}
              >
                もう一度
              </button>
            ) : (
              <button type="button" className="btn" disabled>
                人数が足りません
              </button>
            )}
          </>
        ) : (
          <button type="button" className="btn" disabled>
            ホストが選ぶのを待っています
          </button>
        )
      }
    >
      {/* PC では、写真の枠と同じ幅の 2 列（写真・コメント）に収め、見出しもその幅にそろえる */}
      <div className="result-content">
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
      </div>
      {/* 写真ごとのカード。PC では横に並べ、1 枚ずつ止まるように横にスクロールする（前後のカードが左右の端に少し見える）。
          スマホでは縦に並べる */}
      <div className="result-carousel">
        <div className="result-track" ref={trackRef} onScroll={onTrackScroll}>
          {photos.map((photo, i) => {
            const author = playerOf(photo.authorId);
            const top = mostExclaimed(photo.comments);
            return (
              <section
                key={photo.id} // いま見ているカード。PC では、端に少し見えている前後のカードを半透明にする
                className={`card result-item${i === current ? " current" : ""}`}
              >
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
                {/* PC では、撮った人と本人のコメント（result-owner）を写真の下に、
                  みんなのコメント（result-side）を右の列に置く（Result.css） */}
                <div className="result-detail">
                  <div className="result-owner">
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
                  </div>
                  <div className="result-side">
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
                              exclamations={c.exclamations}
                              tint={exclaimTint(
                                c.exclamations ?? 0,
                                exclaimers,
                              )}
                              mostExclaimed={top.has(c.id)}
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
                      className="btn ghost small result-save result-save-card"
                      disabled={saving !== null}
                      aria-label={`${i + 1} 枚目の写真の視点カードを画像にして保存`}
                      onClick={() => void save(i)}
                    >
                      <Download size={16} aria-hidden="true" />
                      {saving === i ? "作成中…" : "保存"}
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
        {photos.length > 1 && (
          <>
            <button
              type="button"
              className="result-nav prev"
              aria-label="前の写真"
              disabled={current === 0}
              onClick={() => goTo(current - 1)}
            >
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="result-nav next"
              aria-label="次の写真"
              disabled={current === photos.length - 1}
              onClick={() => goTo(current + 1)}
            >
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      {/* いま何枚目を見ているか（PC だけ） */}
      {photos.length > 1 && (
        <div className="result-dots" aria-hidden="true">
          {photos.map((photo, i) => (
            <span
              key={photo.id}
              className={`result-dot${i === current ? " current" : ""}`}
            />
          ))}
        </div>
      )}
      {isHost && (
        <PlayAgainDialog
          open={againOpen}
          onClose={() => setAgainOpen(false)}
          prompt={roomState?.prompt ?? null}
          promptStyle={roomState?.promptStyle ?? "none"}
          connected={connected}
          onStart={(choice) => send({ type: "playAgain", ...choice })}
        />
      )}
    </Screen>
  );
}
