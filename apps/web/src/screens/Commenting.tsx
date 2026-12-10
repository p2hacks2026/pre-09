import {
  type ClientMessage,
  COMMENT_MAX_LENGTH,
  type CommentPoint,
  CommentTextSchema,
  type PostId,
  type RoomState,
} from "@repo/shared";
import { Image as ImageIcon, Lock, Search } from "lucide-react";
import { useState } from "react";
import { isOverLimit, LimitedTextarea } from "../form/LimitedTextarea";
import { Screen } from "../layout/Screen";
import { Magnifier } from "../photo/Magnifier";
import { RoomPhoto } from "../photo/RoomPhoto";
import type { Room } from "../room";
import { Countdown } from "./Countdown";
import { HostSkipButton } from "./HostSkipButton";
import { PlayerProgress } from "./PlayerProgress";

type Props = {
  room: Room;
  roomState: RoomState | null;
  /** いまサーバーとつながっているか */
  connected: boolean;
  /** モードごとの問いかけの文 */
  question: string;
  send: (message: ClientMessage) => void;
};

/**
 * コメント（commenting）。ほかの人の写真を 1 枚ずつ出し、思ったことを書いて「次へ」で進む。進むペースは各自。
 * 最後の写真で「書き終えた」を押したら、みんなを待つ
 */
export function Commenting(props: Props) {
  const { room, roomState } = props;
  const me = roomState?.players.find((p) => p.id === room.playerId);
  // 写真がない人（ほかの人の写真がない人）は、サーバーがはじめから終えたことにする
  return roomState && me?.done ? (
    <CommentingWait {...props} roomState={roomState} />
  ) : (
    <CommentingForm {...props} />
  );
}

/** 書いている途中のコメント（写真ごと）。まだ触っていないものは、サーバーに送ったコメントから始める */
type Draft = {
  text?: string;
  /** 写真の一部分へのコメントにするか */
  part?: boolean;
  /** 虫眼鏡を置いた場所 */
  point?: CommentPoint | null;
};

function CommentingForm({ roomState, room, connected, question, send }: Props) {
  const photos = roomState?.photos ?? [];
  const sent = roomState?.myComments ?? {};
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<PostId, Draft>>({});

  const i = Math.min(index, Math.max(0, photos.length - 1));
  const photo = photos[i];
  const last = i === photos.length - 1;
  const draft = photo ? (drafts[photo.id] ?? {}) : {};
  const saved = photo ? sent[photo.id] : undefined;
  const text = draft.text ?? saved?.text ?? "";
  const point =
    draft.point !== undefined ? draft.point : (saved?.point ?? null);
  const part = draft.part ?? point !== null;

  const update = (patch: Draft) => {
    if (!photo) return;
    setDrafts((d) => ({ ...d, [photo.id]: { ...d[photo.id], ...patch } }));
  };

  // 書いたコメントを送る。空なら送らない（コメントなしとして進む）。前に送ったものと同じなら送り直さない。
  // 一部分を選んでも虫眼鏡を置いていなければ、写真全体へのコメントにする
  const saveCurrent = () => {
    if (!photo) return;
    const parsed = CommentTextSchema.safeParse(text);
    if (!parsed.success) return;
    const sendPoint = part ? point : null;
    if (
      parsed.data === saved?.text &&
      sendPoint?.x === saved?.point?.x &&
      sendPoint?.y === saved?.point?.y
    ) {
      return;
    }
    send({
      type: "comment",
      postId: photo.id,
      text: parsed.data,
      point: sendPoint,
    });
  };

  const next = () => {
    saveCurrent();
    if (last) send({ type: "finishCommenting" });
    else setIndex(i + 1);
  };

  const back = () => {
    saveCurrent();
    setIndex(i - 1);
  };

  return (
    <Screen
      actions={
        <>
          {i > 0 && (
            <button
              type="button"
              className="btn ghost back-button"
              onClick={back}
            >
              戻る
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={next}
            disabled={
              !photo || !connected || isOverLimit(text, COMMENT_MAX_LENGTH)
            }
          >
            {last ? "書き終えた" : "次へ"}
          </button>
        </>
      }
    >
      <div className="screen-title">
        <h1>{question}</h1>
        <Countdown deadline={roomState?.deadline ?? null} />
      </div>
      {photo ? (
        <>
          <div className="comment-target-row">
            <p className="counter">
              {i + 1} / {photos.length} 枚目
            </p>
            <fieldset className="segmented" aria-label="コメントする場所">
              <label>
                <input
                  type="radio"
                  name="comment-target"
                  checked={!part}
                  onChange={() => update({ part: false })}
                />
                <ImageIcon size={14} aria-hidden="true" />
                写真全体
              </label>
              <label>
                <input
                  type="radio"
                  name="comment-target"
                  checked={part}
                  onChange={() => update({ part: true })}
                />
                <Search size={14} aria-hidden="true" />
                一部分
              </label>
            </fieldset>
          </div>
          <RoomPhoto
            room={room}
            postId={photo.id}
            alt={`${i + 1} 枚目の写真`}
            className={part ? "fill picking" : "fill"}
            onPick={part ? (p) => update({ point: p }) : undefined}
            pickLabel="写真の気になったところに虫眼鏡を置く"
          >
            {part &&
              (point ? (
                <Magnifier point={point} />
              ) : (
                <span className="pick-hint">気になったところを押そう</span>
              ))}
          </RoomPhoto>
          <div>
            <label htmlFor="comment" className="field-label">
              {part && point
                ? "虫眼鏡のところを見て思ったこと"
                : "この写真を見て思ったこと"}
            </label>
            <LimitedTextarea
              // 写真を変えたら、入力欄も作り直す
              key={photo.id}
              id="comment"
              maxLength={COMMENT_MAX_LENGTH}
              placeholder="思ったことを書こう（書かずに進んでもよい）"
              value={text}
              onChange={(v) => update({ text: v })}
            />
            <p className="hint with-icon">
              <Lock size={14} aria-hidden="true" />
              全員が書き終えて開かれるまで、ほかの人には見えません
            </p>
          </div>
        </>
      ) : (
        <p className="placeholder">写真を読み込んでいます…</p>
      )}
    </Screen>
  );
}

function CommentingWait({
  room,
  roomState,
  send,
}: Props & { roomState: RoomState }) {
  const isHost = roomState.players.some(
    (p) => p.id === room.playerId && p.isHost,
  );
  const ideahack = roomState.mode === "ideahack";
  return (
    <Screen
      actions={
        ideahack && isHost ? (
          <HostSkipButton
            someoneWorking={roomState.players.some((p) => !p.done)}
            confirmText="待たずに進むと、その人がまだ書いていない写真は、コメントなしになります。"
            onAdvance={() => send({ type: "advance", step: roomState.step })}
          />
        ) : undefined
      }
    >
      <div className="screen-title">
        <h1>書き終えました</h1>
        <Countdown deadline={roomState.deadline} />
      </div>
      <p className="lead">
        {ideahack
          ? "全員が書き終えるか、ホストが進めると、ひっくり返しに進みます。"
          : "全員が書き終えるか、時間になると、ひっくり返しに進みます。"}
      </p>
      {/* スマホでは、みんなの進み具合の下に破線を引き、その下に自分が書いたコメントを並べる（この画面はスクロールしてよい）。
          PC では、自分が書いたコメントを左、みんなの進み具合を右に並べる */}
      <div className="wait">
        <section className="card wait-side">
          <PlayerProgress
            players={roomState.players}
            me={room.playerId}
            doneLabel="書き終えた"
            workingLabel="書いています…"
          />
        </section>
        <section className="wait-main my-comments">
          <h2 className="card-title">あなたが書いたコメント</h2>
          <ul className="my-comments-list">
            {roomState.photos.map((photo, i) => {
              const mine = roomState.myComments[photo.id];
              return (
                <li key={photo.id} className="my-comment">
                  <RoomPhoto
                    room={room}
                    postId={photo.id}
                    alt={`${i + 1} 枚目の写真`}
                    className="thumb"
                  >
                    {mine?.point && <Magnifier point={mine.point} />}
                  </RoomPhoto>
                  <div className="my-comment-body">
                    <div className="my-comment-label">
                      {i + 1} 枚目
                      {mine?.point && (
                        <span className="comment-pointed">
                          <Search size={11} aria-hidden="true" />
                          一部分
                        </span>
                      )}
                    </div>
                    {mine?.text ? (
                      mine.text
                    ) : (
                      <span className="my-comment-empty">コメントなし</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="hint with-icon">
            <Lock size={14} aria-hidden="true" />
            全員が書き終えて開かれるまで、ほかの人には見えません
          </p>
        </section>
      </div>
    </Screen>
  );
}
