import {
  acceptReaction,
  type ClientMessage,
  type Phase,
  type ReactionKind,
  type RoomState,
} from "@repo/shared";
import { Unplug } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { leaveRoom } from "./api";
import { DEV_STATE, DevPhaseSwitcher, isDevRoom } from "./dev/DevPhaseSwitcher";
import { ExitButton } from "./layout/ExitButton";
import { Header } from "./layout/Header";
import { MODE_INFO } from "./modes";
import { clearRoomPhotos } from "./photo/RoomPhoto";
import { ReactionLayer, useFloatingReactions } from "./reaction/Reactions";
import type { Room } from "./room";
import { Commenting } from "./screens/Commenting";
import { Lobby } from "./screens/Lobby";
import { Posting } from "./screens/Posting";
import { Result } from "./screens/Result";
import { Reveal } from "./screens/Reveal";
import { Top } from "./screens/Top";
import { clearSession, loadCurrentSession, saveSession } from "./session";
import { type ConnectionEnd, useRoomConnection } from "./useRoomConnection";

/** 部屋に戻れなくなったときに、トップ画面に出すお知らせ */
const END_NOTICES: Record<ConnectionEnd, string> = {
  invalid: "部屋に戻れませんでした。もう一度ルーム ID を入れてください。",
  replaced: "別の画面でこの部屋に入ったので、この画面はつながりを切りました。",
  kicked: "ホストが、あなたを部屋から外しました。",
};

/** サーバーが操作を受け付けなかったときのお知らせを、出しておく時間 */
const TOAST_MS = 4000;

export function App() {
  // 再読み込みしたときは、このタブで入っていた部屋に戻る
  const [room, setRoom] = useState<Room | null>(loadCurrentSession);
  // 開発用の仮の部屋（DevPhaseSwitcher）で出すフェーズ。本物の部屋のフェーズは、サーバーから受け取る
  const [devPhase, setDevPhase] = useState<Phase>("lobby");
  const [notice, setNotice] = useState("");
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const floating = useFloatingReactions();

  const backToTop = (message = "") => {
    if (room) clearSession(room.roomId);
    clearRoomPhotos();
    setRoom(null);
    setDevPhase("lobby");
    setNotice(message);
  };

  const dev = isDevRoom(room);
  const connection = useRoomConnection(dev ? null : room, {
    onEnd: (reason) => backToTop(END_NOTICES[reason]),
    onReaction: floating.add,
    onError: (text) => setToast({ id: Date.now(), text }),
  });
  const roomState = dev ? { ...DEV_STATE, phase: devPhase } : connection.state;
  // つながるまでは待機画面を出す（待機画面に「つないでいます…」が出る）
  const phase = roomState?.phase ?? "lobby";

  // 結果から「ルームに戻る」「もう一度」で新しいゲームになったら、前のゲームの写真（サーバーでも消した）を捨てる
  useEffect(() => {
    if (phase === "lobby" || phase === "posting") clearRoomPhotos();
  }, [phase]);

  // お知らせは、しばらくしたら消す
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(id);
  }, [toast]);

  // リアクション: 1 秒に送れる数を超えた分は、サーバーに送らず、浮かべもしない（サーバーと同じ数で止める）。
  // 自分の画面では、サーバーの返事を待たずにすぐ浮かべる（サーバーは押した人には送り返さない）
  const reactionHistory = useRef<number[]>([]);
  const react = (kind: ReactionKind) => {
    const history = acceptReaction(reactionHistory.current, Date.now());
    if (!history) return;
    reactionHistory.current = history;
    connection.send({ type: "reaction", kind });
    floating.add(kind);
  };

  const enter = (r: Room) => {
    saveSession(r);
    setRoom(r);
    setDevPhase("lobby");
    setNotice("");
  };
  // 待機画面の「退出」。サーバーから参加者を消す（届かなくても、画面はトップに戻す）
  const exit = () => {
    if (room && !dev) void leaveRoom(room).catch(() => {});
    backToTop();
  };
  // 開発用の仮の部屋では、サーバーにつながないので、主なボタンで自分の画面だけ次のフェーズに進める
  const send = dev ? () => {} : connection.send;

  return (
    <div className="app">
      {/* 開発用の画面は、開発サーバー（pnpm dev など）でだけ出す。デプロイした画面には出さない */}
      {import.meta.env.DEV && (
        <DevPhaseSwitcher
          room={room}
          phase={phase}
          onChange={(r, p) => {
            setRoom(r);
            setDevPhase(p);
          }}
        />
      )}
      {room && (
        <Header
          room={room}
          phase={phase}
          leading={phase === "lobby" ? <ExitButton onExit={exit} /> : undefined}
        />
      )}
      {/* 一度つながってから切れたとき。待機画面は参加者の数のところに出すので、ここには出さない */}
      {room && !dev && roomState && !connection.connected && (
        <p className="connection-banner" role="status">
          <Unplug size={16} aria-hidden="true" />
          サーバーとの接続が切れました。つなぎ直しています…
        </p>
      )}
      {/* トップ画面は、PC で大きく見せたいので横に広げる */}
      <main className={room ? "app-main" : "app-main wide"}>
        {room ? (
          <PhaseScreen
            room={room}
            roomState={roomState}
            connected={dev || connection.connected}
            send={send}
            phase={phase}
            onReact={react}
          />
        ) : (
          <Top onEnter={enter} notice={notice} />
        )}
      </main>
      {phase === "reveal" && (
        <ReactionLayer items={floating.items} onDone={floating.remove} />
      )}
      {toast && (
        <p key={toast.id} className="toast" role="alert">
          {toast.text}
        </p>
      )}
    </div>
  );
}

type PhaseScreenProps = {
  room: Room;
  roomState: RoomState | null;
  connected: boolean;
  send: (message: ClientMessage) => void;
  phase: Phase;
  onReact: (kind: ReactionKind) => void;
};

/** いまのフェーズの画面 */
function PhaseScreen({
  room,
  roomState,
  connected,
  send,
  phase,
  onReact,
}: PhaseScreenProps) {
  const mode = roomState?.mode ?? "casual";
  switch (phase) {
    case "lobby":
      return (
        <Lobby
          room={room}
          roomState={roomState}
          connected={connected}
          onStart={() => send({ type: "start" })}
          onRename={(name) => send({ type: "rename", name })}
          onTransferHost={(playerId) =>
            send({ type: "transferHost", playerId })
          }
          onKick={(playerId) => send({ type: "kick", playerId })}
          onSetMode={(mode) => send({ type: "setMode", mode })}
          onSetPromptStyle={(style) => send({ type: "setPromptStyle", style })}
          onSetCustomPrompt={(text) => send({ type: "setCustomPrompt", text })}
        />
      );
    case "posting":
      return (
        <Posting
          room={room}
          roomState={roomState}
          connected={connected}
          // お題はサーバーが始めたときに決め、全員に同じものを送る。「なし」なら null で、出さない
          prompt={roomState?.prompt ?? null}
          send={send}
        />
      );
    case "commenting":
      return (
        <Commenting
          room={room}
          roomState={roomState}
          connected={connected}
          question={MODE_INFO[mode].commentQuestion}
          send={send}
        />
      );
    case "reveal":
      return (
        <Reveal
          room={room}
          roomState={roomState}
          connected={connected}
          send={send}
          onReact={onReact}
        />
      );
    case "result":
      return (
        <Result
          room={room}
          roomState={roomState}
          connected={connected}
          send={send}
        />
      );
  }
}
