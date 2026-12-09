import type { ClientMessage, Phase, RoomState } from "@repo/shared";
import { useState } from "react";
import { leaveRoom } from "./api";
import { DEV_STATE, DevPhaseSwitcher, isDevRoom } from "./dev/DevPhaseSwitcher";
import { ExitButton } from "./layout/ExitButton";
import { Header } from "./layout/Header";
import { MODE_INFO } from "./modes";
import { nextPhase } from "./phases";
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

export function App() {
  // 再読み込みしたときは、このタブで入っていた部屋に戻る
  const [room, setRoom] = useState<Room | null>(loadCurrentSession);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [notice, setNotice] = useState("");

  const backToTop = (message = "") => {
    if (room) clearSession(room.roomId);
    setRoom(null);
    setPhase("lobby");
    setNotice(message);
  };

  const dev = isDevRoom(room);
  const connection = useRoomConnection(dev ? null : room, (reason) =>
    backToTop(END_NOTICES[reason]),
  );
  const roomState = dev ? DEV_STATE : connection.state;

  const enter = (r: Room) => {
    saveSession(r);
    setRoom(r);
    setPhase("lobby");
    setNotice("");
  };
  // 待機画面の「退出」。サーバーから参加者を消す（届かなくても、画面はトップに戻す）
  const exit = () => {
    if (room && !dev) void leaveRoom(room).catch(() => {});
    backToTop();
  };
  // 仮: フェーズはまだサーバーから受け取っていないので、主なボタンで自分の画面だけ次のフェーズに進める。
  // フェーズをサーバーから受け取るようになったら（#40・#41）、置き換える
  const next = () => setPhase(nextPhase);

  return (
    <div className="app">
      {/* 開発用の画面は、開発サーバー（pnpm dev など）でだけ出す。デプロイした画面には出さない */}
      {import.meta.env.DEV && (
        <DevPhaseSwitcher
          room={room}
          phase={phase}
          onChange={(r, p) => {
            setRoom(r);
            setPhase(p);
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
      {/* トップ画面は、PC で大きく見せたいので横に広げる */}
      <main className={room ? "app-main" : "app-main wide"}>
        {room ? (
          <PhaseScreen
            room={room}
            roomState={roomState}
            connected={dev || connection.connected}
            send={connection.send}
            phase={phase}
            onNext={next}
            onFinish={() => backToTop()}
          />
        ) : (
          <Top onEnter={enter} notice={notice} />
        )}
      </main>
    </div>
  );
}

type PhaseScreenProps = {
  room: Room;
  roomState: RoomState | null;
  connected: boolean;
  send: (message: ClientMessage) => void;
  phase: Phase;
  onNext: () => void;
  onFinish: () => void;
};

/** いまのフェーズの画面 */
function PhaseScreen({
  room,
  roomState,
  connected,
  send,
  phase,
  onNext,
  onFinish,
}: PhaseScreenProps) {
  const mode = roomState?.mode ?? "casual";
  switch (phase) {
    case "lobby":
      return (
        <Lobby
          room={room}
          roomState={roomState}
          connected={connected}
          onStart={onNext}
          onRename={(name) => send({ type: "rename", name })}
          onTransferHost={(playerId) =>
            send({ type: "transferHost", playerId })
          }
          onKick={(playerId) => send({ type: "kick", playerId })}
          onSetMode={(mode) => send({ type: "setMode", mode })}
        />
      );
    case "posting":
      return (
        <Posting
          // 仮: どのお題を出すか（なし・ホストが決める・ランダム）は #77 で決める。いまは候補の 1 つ目
          prompt={MODE_INFO[mode].prompts[0] ?? null}
          onSubmit={onNext}
        />
      );
    case "commenting":
      return (
        <Commenting
          question={MODE_INFO[mode].commentQuestion}
          onNext={onNext}
        />
      );
    case "reveal":
      return <Reveal onNext={onNext} />;
    case "result":
      return <Result onFinish={onFinish} />;
  }
}
