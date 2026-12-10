import type {
  ClientMessage,
  Photo,
  PlayerId,
  ReactionKind,
  RevealCursor,
  RoomState,
} from "@repo/shared";
import { Lock } from "lucide-react";
import { useState } from "react";
import { Screen } from "../layout/Screen";
import { Magnifier } from "../photo/Magnifier";
import { RoomPhoto } from "../photo/RoomPhoto";
import { ReactionBar } from "../reaction/Reactions";
import type { Room } from "../room";
import { CommentCard } from "./CommentCard";

type Props = {
  room: Room;
  roomState: RoomState | null;
  /** いまサーバーとつながっているか */
  connected: boolean;
  send: (message: ClientMessage) => void;
  /** リアクションのボタンを押したとき */
  onReact: (kind: ReactionKind) => void;
};

/** ホストのボタンの文。押すと、サーバーが全員の画面をそろえて 1 つ進める */
function actionLabel(cursor: RevealCursor, lastPhoto: boolean): string {
  if (cursor.openedComments < cursor.totalComments) {
    return cursor.openedComments === 0 ? "コメントを開く" : "次のコメント";
  }
  if (!cursor.reasonRevealed) return "本人のコメントをひっくり返す";
  return lastPhoto ? "結果を見る" : "次の写真へ";
}

/**
 * ひっくり返し（reveal）。写真ごとに、コメントを 1 件ずつ開き、最後に撮った理由と撮った人をひっくり返す。
 * 開くのはホストで、サーバーが全員の画面で同時に開く。みんなはリアクションを送れる。
 * 演出では光の点滅・強い画面の反転・急な場面転換を使わず、ふわっと出す・ゆっくり回す（CLAUDE.md の判断の基準）
 */
export function Reveal({ room, roomState, connected, send, onReact }: Props) {
  // 押したときの step。サーバーから次の状態が届くまで、ボタンを押せないようにする
  const [pressedStep, setPressedStep] = useState<number | null>(null);
  const cursor = roomState?.reveal ?? null;
  const photos = roomState?.photos ?? [];
  const photo = cursor ? photos[cursor.photoIndex] : undefined;

  if (!roomState || !cursor || !photo) {
    return (
      <Screen>
        <p className="placeholder">読み込んでいます…</p>
      </Screen>
    );
  }

  const playerOf = (id: PlayerId) => {
    const p = roomState.players.find((p) => p.id === id);
    return {
      name: p?.name ?? "？",
      avatar: p?.avatar ?? 0,
      avatarUrl: p?.avatarUrl ?? null,
    };
  };
  // 写真の上に置く虫眼鏡。コメントを開くあいだは、いま開いたコメントのものだけ。ひっくり返したら全部
  const markers = cursor.reasonRevealed
    ? photo.comments
    : photo.comments.slice(
        Math.max(0, cursor.openedComments - 1),
        cursor.openedComments,
      );
  const isHost = roomState.players.some(
    (p) => p.id === room.playerId && p.isHost,
  );
  const lastPhoto = cursor.photoIndex === photos.length - 1;
  // 写真の大きさ。コメントと理由のカードが増えるにつれて小さくし、スマホでも 1 画面に収める
  const photoSize = cursor.reasonRevealed
    ? "small"
    : cursor.openedComments > 0 && cursor.openedComments >= cursor.totalComments
      ? "medium"
      : "large";
  const advance = () => {
    setPressedStep(roomState.step);
    send({ type: "advance", step: roomState.step });
  };

  return (
    <Screen
      actions={
        <>
          {/* 観戦している人（Discord でゲームの途中に開いた人）は、見るだけ。ほかの人のリアクションは浮かぶ */}
          {!roomState.watching && (
            <ReactionBar onReact={onReact} disabled={!connected} />
          )}
          {isHost ? (
            <button
              type="button"
              className="btn"
              onClick={advance}
              disabled={!connected || pressedStep === roomState.step}
            >
              {actionLabel(cursor, lastPhoto)}
            </button>
          ) : (
            <button type="button" className="btn" disabled>
              ホストが進めるのを待っています
            </button>
          )}
        </>
      }
    >
      <div className="reveal-head">
        <span className="counter">
          {cursor.photoIndex + 1} / {photos.length} 枚目
        </span>
        {/* 自分の写真だけは、ひっくり返す前から自分には分かる */}
        {photo.authorId === room.playerId && !cursor.reasonRevealed && (
          <span className="badge">あなたの写真</span>
        )}
        {roomState.watching && <span className="badge muted">観戦中</span>}
      </div>
      {/* 写真を変えたら作り直し、ふわっと出す */}
      <RoomPhoto
        key={photo.id}
        room={room}
        postId={photo.id}
        alt={`${cursor.photoIndex + 1} 枚目の写真`}
        className={`${photoSize} appear`}
      >
        {markers.map(
          (c) =>
            c.point && (
              <Magnifier
                key={c.id}
                point={c.point}
                avatar={playerOf(c.authorId).avatar}
                avatarUrl={playerOf(c.authorId).avatarUrl}
                appear
              />
            ),
        )}
      </RoomPhoto>
      <RevealBody
        cursor={cursor}
        photo={photo}
        playerOf={playerOf}
        me={room.playerId}
      />
    </Screen>
  );
}

type BodyProps = {
  cursor: RevealCursor;
  photo: Photo;
  playerOf: (id: PlayerId) => {
    name: string;
    avatar: number;
    avatarUrl: string | null;
  };
  me: PlayerId;
};

/**
 * 写真の下。コメントを開くあいだは、いま開いたコメントだけを大きく出す。
 * 全部開いたら撮った理由のカード（まだ表）を出し、ひっくり返したら、コメントを一覧にする。
 * 理由のカードは、ひっくり返す前とあとで同じ場所に置き、作り直さずにゆっくり回す
 */
function RevealBody({ cursor, photo, playerOf, me }: BodyProps) {
  const allOpened = cursor.openedComments >= cursor.totalComments;
  // いま開いたコメント（最後に開いたもの）
  const current =
    cursor.openedComments > 0
      ? photo.comments[cursor.openedComments - 1]
      : undefined;
  return (
    <>
      {cursor.reasonRevealed ? (
        photo.comments.length > 0 && (
          // ひっくり返したあとは、理由のカードの下に出す（CSS の order）
          <ul className="comments reveal-comments">
            {photo.comments.map((c) => (
              <li key={c.id}>
                <CommentCard
                  {...playerOf(c.authorId)}
                  text={c.text}
                  pointed={c.point !== null}
                />
              </li>
            ))}
          </ul>
        )
      ) : current ? (
        <>
          <p className="counter">
            {cursor.openedComments} / {cursor.totalComments} 件目のコメント
          </p>
          <CommentCard
            key={current.id}
            big
            {...playerOf(current.authorId)}
            text={current.text}
            pointed={current.point !== null}
          />
        </>
      ) : cursor.totalComments > 0 ? (
        <p className="placeholder with-icon">
          <Lock size={16} aria-hidden="true" />
          みんなのコメント（{cursor.totalComments} 件）は、まだ閉じています
        </p>
      ) : (
        <p className="hint">この写真には、コメントがありませんでした。</p>
      )}
      {allOpened && (
        <ReasonCard
          revealed={cursor.reasonRevealed}
          reason={photo.reason}
          author={
            photo.authorId === me
              ? "あなた"
              : photo.authorId
                ? `${playerOf(photo.authorId).name}さん`
                : null
          }
        />
      )}
    </>
  );
}

type ReasonCardProps = {
  revealed: boolean;
  reason: string | null;
  /** 撮った人（「あおいさん」「あなた」）。ひっくり返すまでは null */
  author: string | null;
};

/** 撮った理由のカード。ひっくり返すと、ゆっくり回って裏の理由と撮った人が出る */
function ReasonCard({ revealed, reason, author }: ReasonCardProps) {
  return (
    <div className={revealed ? "flip flipped" : "flip"}>
      <div className="flip-inner">
        <div className="flip-face front" aria-hidden={revealed}>
          本人のコメントは…？
        </div>
        <div className="flip-face back" aria-hidden={!revealed}>
          {revealed && (
            <>
              <div className="flip-label">{author}のコメント</div>
              <div className="flip-reason">{reason}</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
