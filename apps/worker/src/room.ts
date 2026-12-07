import { DurableObject } from "cloudflare:workers";
import {
  type ClientMessage,
  ClientMessageSchema,
  type ServerMessage,
} from "@repo/shared";

/** 受け取ったメッセージを、JSON として読んでから Zod で確かめる */
function parseClientMessage(
  message: string | ArrayBuffer,
): ClientMessage | null {
  if (typeof message !== "string") return null;
  let json: unknown;
  try {
    json = JSON.parse(message);
  } catch {
    return null;
  }
  const result = ClientMessageSchema.safeParse(json);
  return result.success ? result.data : null;
}

function send(ws: WebSocket, message: ServerMessage) {
  ws.send(JSON.stringify(message));
}

/**
 * 1 つの部屋。参加者の WebSocket 接続を持ち、メッセージを同じ部屋の全員に配る。
 * WebSocket は Hibernation API（ctx.acceptWebSocket）で受け付けるので、
 * 誰も話していないあいだは Durable Object がメモリから降りても接続は切れない。
 */
export class Room extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("WebSocket で接続してください", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    // ws.accept() だと Hibernation が効かないので、ctx.acceptWebSocket() を使う
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    const parsed = parseClientMessage(message);
    if (!parsed) {
      send(ws, { type: "error", error: "メッセージの形が正しくありません" });
      return;
    }
    // 仮: 送った本人以外の、同じ部屋の全員に配る（Issue #13 の動作確認用）
    const data = JSON.stringify({
      type: "message",
      text: parsed.text,
    } satisfies ServerMessage);
    for (const peer of this.ctx.getWebSockets()) {
      if (peer === ws) continue;
      try {
        peer.send(data);
      } catch {
        // 切れかけの接続に送れなくても、ほかの人には配る
      }
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string) {
    try {
      ws.close(code, reason);
    } catch {
      // すでに閉じている
    }
  }
}
