import {
  type ClientMessage,
  CloseCode,
  type RoomState,
  type ServerMessage,
  ServerMessageSchema,
} from "@repo/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { roomExists } from "./api";
import type { Room } from "./room";

/** 部屋に戻れなくなった理由 */
export type ConnectionEnd = "invalid" | "replaced" | "kicked";

/** つなぎ直すまでの待ち時間の上限 */
const MAX_RETRY_DELAY_MS = 10_000;

function parseServerMessage(data: unknown): ServerMessage | null {
  if (typeof data !== "string") return null;
  try {
    const result = ServerMessageSchema.safeParse(JSON.parse(data));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/**
 * 部屋の WebSocket につなぎ、サーバーから届く部屋の状態を返す。
 * 切れたら少しずつ間をあけてつなぎ直す。トークンが通らない・部屋がなくなったときは onEnd を呼ぶ。
 * room が null のあいだはつながない。send はつながっているときだけ送る（つながっていなければ捨てる）
 */
export function useRoomConnection(
  room: Room | null,
  onEnd: (reason: ConnectionEnd) => void,
): {
  state: RoomState | null;
  connected: boolean;
  send: (message: ClientMessage) => void;
} {
  const [state, setState] = useState<RoomState | null>(null);
  const [connected, setConnected] = useState(false);
  // onEnd が変わるたびにつなぎ直さないよう、最新の onEnd を ref に入れておく
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });

  const socketRef = useRef<WebSocket | null>(null);

  const roomId = room?.roomId;
  const token = room?.token;

  useEffect(() => {
    setState(null);
    setConnected(false);
    if (!roomId || !token) return;

    let stopped = false;
    let retryTimer: number | undefined;
    let attempt = 0;

    const end = (reason: ConnectionEnd) => {
      stopped = true;
      onEndRef.current(reason);
    };

    const retry = async () => {
      // 部屋がなくなっていたら（期限切れ・後片付けのあと）、つなぎ直しても戻れない
      const exists = await roomExists(roomId).catch(() => true);
      if (stopped) return;
      if (!exists) {
        end("invalid");
        return;
      }
      const delay = Math.min(1000 * 2 ** attempt, MAX_RETRY_DELAY_MS);
      attempt++;
      retryTimer = window.setTimeout(connect, delay);
    };

    const connect = () => {
      const url = new URL(`/api/rooms/${roomId}/ws`, window.location.href);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      const socket = new WebSocket(url);
      socketRef.current = socket;
      socket.onopen = () => {
        const hello: ClientMessage = { type: "hello", token };
        socket.send(JSON.stringify(hello));
      };
      socket.onmessage = (e) => {
        const message = parseServerMessage(e.data);
        if (message?.type === "state") {
          attempt = 0;
          setState(message.state);
          setConnected(true);
        }
      };
      socket.onclose = (e) => {
        if (stopped) return;
        setConnected(false);
        if (e.code === CloseCode.InvalidSession) end("invalid");
        else if (e.code === CloseCode.Replaced) end("replaced");
        else if (e.code === CloseCode.Kicked) end("kicked");
        else void retry();
      };
    };

    connect();
    return () => {
      stopped = true;
      window.clearTimeout(retryTimer);
      socketRef.current?.close(1000);
      socketRef.current = null;
    };
  }, [roomId, token]);

  const send = useCallback((message: ClientMessage) => {
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }, []);

  return { state, connected, send };
}
