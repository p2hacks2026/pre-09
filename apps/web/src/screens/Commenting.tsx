import {
  type ClientMessage,
  COMMENT_MAX_LENGTH,
  CommentTextSchema,
  type PostId,
  type RoomState,
} from "@repo/shared";
import { Lock } from "lucide-react";
import { useState } from "react";
import { isOverLimit, LimitedTextarea } from "../form/LimitedTextarea";
import { Screen } from "../layout/Screen";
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

function CommentingForm({ roomState, room, connected, question, send }: Props) {
  const photos = roomState?.photos ?? [];
  const sent = roomState?.myComments ?? {};
  const [index, setIndex] = useState(0);
  // 書いている途中のコメント（写真ごと）。まだ書いていない写真は、サーバーに送ったコメントから始める
  const [drafts, setDrafts] = useState<Record<PostId, string>>({});

  const i = Math.min(index, Math.max(0, photos.length - 1));
  const photo = photos[i];
  const last = i === photos.length - 1;
  const text = photo ? (drafts[photo.id] ?? sent[photo.id] ?? "") : "";

  // 書いたコメントを送る。空なら送らない（コメントなしとして進む）。前に送ったものと同じなら送り直さない
  const saveCurrent = () => {
    if (!photo) return;
    const parsed = CommentTextSchema.safeParse(text);
    if (parsed.success && parsed.data !== sent[photo.id]) {
      send({ type: "comment", postId: photo.id, text: parsed.data });
    }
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
          <p className="counter">
            {i + 1} / {photos.length} 枚目
          </p>
          <RoomPhoto
            room={room}
            postId={photo.id}
            alt={`${i + 1} 枚目の写真`}
          />
          <div>
            <label htmlFor="comment" className="field-label">
              この写真を見て思ったこと
            </label>
            <LimitedTextarea
              // 写真を変えたら、入力欄も作り直す
              key={photo.id}
              id="comment"
              maxLength={COMMENT_MAX_LENGTH}
              placeholder="思ったことを書こう（書かずに進んでもよい）"
              value={text}
              onChange={(v) => setDrafts((d) => ({ ...d, [photo.id]: v }))}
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
      <section className="card">
        <PlayerProgress
          players={roomState.players}
          me={room.playerId}
          doneLabel="書き終えた"
          workingLabel="書いています…"
        />
      </section>
    </Screen>
  );
}
