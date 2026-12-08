import type { Phase } from "@repo/shared";
import { useState } from "react";
import { DevPhaseSwitcher } from "./dev/DevPhaseSwitcher";
import { ExitButton } from "./layout/ExitButton";
import { Header } from "./layout/Header";
import { nextPhase } from "./phases";
import type { Room } from "./room";
import { Commenting } from "./screens/Commenting";
import { Lobby } from "./screens/Lobby";
import { Posting } from "./screens/Posting";
import { Result } from "./screens/Result";
import { Reveal } from "./screens/Reveal";
import { Top } from "./screens/Top";

export function App() {
  const [room, setRoom] = useState<Room | null>(null);
  const [phase, setPhase] = useState<Phase>("lobby");

  const enter = (r: Room) => {
    setRoom(r);
    setPhase("lobby");
  };
  const leave = () => {
    setRoom(null);
    setPhase("lobby");
  };
  // 仮: サーバーとはまだ WebSocket でつないでいないので、主なボタンで次のフェーズに進める。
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
          leading={
            // 仮: 退出しても、まだサーバーには伝えない（参加者の出入りは #37 で作る）
            phase === "lobby" ? <ExitButton onExit={leave} /> : undefined
          }
        />
      )}
      <main className="app-main">
        {room ? (
          <PhaseScreen
            room={room}
            phase={phase}
            onNext={next}
            onLeave={leave}
          />
        ) : (
          <Top onEnter={enter} />
        )}
      </main>
    </div>
  );
}

type PhaseScreenProps = {
  room: Room;
  phase: Phase;
  onNext: () => void;
  onLeave: () => void;
};

/** いまのフェーズの画面 */
function PhaseScreen({ room, phase, onNext, onLeave }: PhaseScreenProps) {
  switch (phase) {
    case "lobby":
      return <Lobby room={room} onStart={onNext} />;
    case "posting":
      return <Posting onSubmit={onNext} />;
    case "commenting":
      return <Commenting onNext={onNext} />;
    case "reveal":
      return <Reveal onNext={onNext} />;
    case "result":
      return <Result onFinish={onLeave} />;
  }
}
