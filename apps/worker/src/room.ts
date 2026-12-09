import { DurableObject } from "cloudflare:workers";
import {
  type ClientMessage,
  ClientMessageSchema,
  CloseCode,
  type JoinResponse,
  type Mode,
  type Phase,
  type PlayerId,
  type PlayerName,
  type PostId,
  ROOM_CAPACITY,
  type RoomId,
  type ServerMessage,
  type SessionToken,
} from "@repo/shared";
import { canViewPhoto, newPhotoKey } from "./photo";
import { type PlayerRow, type RoomData, roomStateFor } from "./roomState";

/** WebSocket の attachment（2KB まで）。参加者 ID だけを入れる */
type Attachment = { playerId: PlayerId };

/** 参加できなかったときの理由 */
export type JoinFailure = "full" | "started";

export type JoinResult =
  | { ok: true; value: JoinResponse }
  | { ok: false; reason: JoinFailure };

export type LeaveResult = "ok" | "invalid" | "started";

/** 写真のアップロードの結果。invalid はトークンが正しくない、closed は posting ではない */
export type UploadPhotoResult =
  | { ok: true; postId: PostId }
  | { ok: false; reason: "invalid" | "closed" };

/** 写真を探した結果。見せてはいけない写真は、あるかどうかも教えず notFound にする */
export type FindPhotoResult =
  | { ok: true; key: string }
  | { ok: false; reason: "invalid" | "notFound" };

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
  try {
    ws.send(JSON.stringify(message));
  } catch {
    // 切れかけの接続に送れなくても、ほかの人には配る
  }
}

function attachmentOf(ws: WebSocket): Attachment | null {
  return (ws.deserializeAttachment() as Attachment | null) ?? null;
}

/** 推測できないトークン（32 バイトの乱数を 16 進数にしたもの） */
function randomToken(): SessionToken {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

type RoomRow = { room_id: string; phase: string; mode: string };
type PlayerSqlRow = {
  id: string;
  token: string;
  name: string;
  is_host: number;
};
type PostSqlRow = {
  author_id: string;
  photo_key: string;
  reason: string | null;
};

/**
 * 1 つの部屋。参加者と、参加者の WebSocket 接続を持つ。
 * WebSocket は Hibernation API（ctx.acceptWebSocket）で受け付けるので、
 * 誰も話していないあいだは Durable Object がメモリから降りても接続は切れない。
 * そのため状態はメモリに置かず、部屋と参加者は SQLite に、接続ごとの参加者 ID は attachment に置く。
 */
export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      // 部屋は 1 行だけ
      ctx.storage.sql.exec(
        `CREATE TABLE IF NOT EXISTS room (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          room_id TEXT NOT NULL,
          phase TEXT NOT NULL,
          mode TEXT NOT NULL DEFAULT 'casual'
        )`,
      );
      // mode の列を足す前に作った部屋（デプロイ済みの部屋）にも、列を足す
      const columns = ctx.storage.sql
        .exec<{ name: string }>("PRAGMA table_info(room)")
        .toArray();
      if (!columns.some((c) => c.name === "mode")) {
        ctx.storage.sql.exec(
          "ALTER TABLE room ADD COLUMN mode TEXT NOT NULL DEFAULT 'casual'",
        );
      }
      // seq は参加した順
      ctx.storage.sql.exec(
        `CREATE TABLE IF NOT EXISTS players (
          seq INTEGER PRIMARY KEY AUTOINCREMENT,
          id TEXT NOT NULL UNIQUE,
          token TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          is_host INTEGER NOT NULL
        )`,
      );
      // 投稿は 1 人 1 行（1 人 1 枚）。写真の画像は R2 に置き、ここには R2 のキー（photo_key）だけを置く。
      // 写真を選び直したら、id（投稿 ID）と photo_key を新しくする。reason は撮った理由を受け取るまで NULL
      ctx.storage.sql.exec(
        `CREATE TABLE IF NOT EXISTS posts (
          author_id TEXT PRIMARY KEY,
          id TEXT NOT NULL UNIQUE,
          photo_key TEXT NOT NULL,
          reason TEXT
        )`,
      );
    });
  }

  // ---- 部屋の Worker（index.ts）から呼ぶ RPC ----

  /** 参加者を足す。asHost は部屋を作った人のときだけ true にする */
  async addPlayer(
    roomId: RoomId,
    name: PlayerName,
    asHost: boolean,
  ): Promise<JoinResult> {
    const room = this.readRoom();
    if (!room) {
      this.ctx.storage.sql.exec(
        "INSERT INTO room (id, room_id, phase) VALUES (1, ?, ?)",
        roomId,
        "lobby" satisfies Phase,
      );
    } else if (room.phase !== "lobby") {
      // ゲームが始まったら、新しい人は入れない（再接続はトークンでできる）
      return { ok: false, reason: "started" };
    }
    if (this.readPlayers().length >= ROOM_CAPACITY) {
      return { ok: false, reason: "full" };
    }
    const playerId = crypto.randomUUID();
    const token = randomToken();
    this.ctx.storage.sql.exec(
      "INSERT INTO players (id, token, name, is_host) VALUES (?, ?, ?, ?)",
      playerId,
      token,
      name,
      asHost ? 1 : 0,
    );
    this.broadcastState();
    return { ok: true, value: { roomId, playerId, token } };
  }

  /** 待機画面の「退出」 */
  async removePlayer(token: SessionToken): Promise<LeaveResult> {
    const player = this.findPlayerByToken(token);
    if (!player) return "invalid";
    if (!this.inLobby()) return "started";
    this.deletePlayer(player, CloseCode.InvalidSession, "退出しました");
    return "ok";
  }

  /**
   * 写真を R2 に保存し、送った人の投稿の写真にする（posting のあいだだけ）。
   * 1 人 1 枚なので、選び直したら前の写真と置き換え、前の写真は R2 から消す。
   * JPEG か・大きさが上限以下かは、呼ぶ前に Worker（index.ts）で確かめておく
   */
  async uploadPhoto(
    token: SessionToken,
    photo: Uint8Array,
  ): Promise<UploadPhotoResult> {
    const before = this.uploader(token);
    if (!before.ok) return before;
    const key = newPhotoKey(this.ctx.id.toString());
    await this.env.PHOTOS.put(key, photo, {
      httpMetadata: { contentType: "image/jpeg" },
    });
    // R2 に書いているあいだに、ほかの処理（フェーズが進む・退出など）が動いているかもしれないので、もう一度確かめる
    const after = this.uploader(token);
    if (!after.ok) {
      await this.deletePhotoObject(key);
      return after;
    }
    // ここから SQLite を書き換えるまでは await を挟まないので、同じ人が続けて送っても、前の写真を取りこぼさない
    const old = this.ctx.storage.sql
      .exec<{ photo_key: string }>(
        "SELECT photo_key FROM posts WHERE author_id = ?",
        after.player.id,
      )
      .toArray()[0];
    const postId = crypto.randomUUID();
    this.ctx.storage.sql.exec(
      `INSERT INTO posts (author_id, id, photo_key) VALUES (?, ?, ?)
       ON CONFLICT (author_id) DO UPDATE SET id = excluded.id, photo_key = excluded.photo_key`,
      after.player.id,
      postId,
      key,
    );
    // 撮った理由まで投稿したあとに選び直したら、自分の投稿（myPost）の ID が変わるので知らせる
    this.broadcastState();
    if (old) await this.deletePhotoObject(old.photo_key);
    return { ok: true, postId };
  }

  /** 写真を受け取る人に、その写真を見せてよいか確かめ、R2 のキーを返す */
  async findPhoto(
    token: SessionToken,
    postId: PostId,
  ): Promise<FindPhotoResult> {
    const viewer = this.findPlayerByToken(token);
    if (!viewer) return { ok: false, reason: "invalid" };
    const room = this.readRoom();
    const post = this.ctx.storage.sql
      .exec<PostSqlRow>(
        "SELECT author_id, photo_key, reason FROM posts WHERE id = ?",
        postId,
      )
      .toArray()[0];
    if (
      !room ||
      !post ||
      !canViewPhoto(room.phase, viewer.id, {
        authorId: post.author_id,
        reason: post.reason,
      })
    ) {
      return { ok: false, reason: "notFound" };
    }
    return { ok: true, key: post.photo_key };
  }

  /** 写真をアップロードしてよい参加者か。トークンが正しく、posting のときだけ */
  private uploader(
    token: SessionToken,
  ):
    | { ok: true; player: PlayerRow }
    | { ok: false; reason: "invalid" | "closed" } {
    const player = this.findPlayerByToken(token);
    if (!player) return { ok: false, reason: "invalid" };
    if (this.readRoom()?.phase !== "posting") {
      return { ok: false, reason: "closed" };
    }
    return { ok: true, player };
  }

  /** R2 の写真を消す。消せなくても、部屋の後片付け（#42）で部屋ごと消えるので、エラーにはしない */
  private async deletePhotoObject(key: string) {
    try {
      await this.env.PHOTOS.delete(key);
    } catch (e) {
      console.error("写真を R2 から消せませんでした", key, e);
    }
  }

  /**
   * 参加者を消す。参加者を消すのは、待機画面の「退出」と、ホストの「部屋からキック」だけ。
   * 消した人の接続は閉じる（code で、つなぎ直しても戻れないことを伝える）
   */
  private deletePlayer(player: PlayerRow, code: number, reason: string) {
    this.ctx.storage.sql.exec("DELETE FROM players WHERE id = ?", player.id);
    if (player.isHost) {
      // 仮: ホストが退出したら、残っている人のうち一番先に入った人をホストにする
      this.ctx.storage.sql.exec(
        "UPDATE players SET is_host = 1 WHERE seq = (SELECT MIN(seq) FROM players)",
      );
    }
    for (const ws of this.ctx.getWebSockets()) {
      if (attachmentOf(ws)?.playerId === player.id) ws.close(code, reason);
    }
    this.broadcastState();
  }

  // ---- WebSocket ----

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("WebSocket で接続してください", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    // ws.accept() だと Hibernation が効かないので、ctx.acceptWebSocket() を使う。
    // 誰の接続かは、最初の hello でトークンを受け取ってから attachment に入れる
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    const parsed = parseClientMessage(message);
    if (!parsed) {
      send(ws, { type: "error", error: "メッセージの形が正しくありません" });
      return;
    }
    if (parsed.type === "hello") {
      this.hello(ws, parsed.token);
      return;
    }
    // hello のあとのメッセージは、送った参加者が決まっている
    const sender = this.senderOf(ws);
    if (!sender) {
      send(ws, { type: "error", error: "先に hello を送ってください" });
      return;
    }
    // 名前の変更・ホストの譲渡・キックは、待機画面でだけできる
    switch (parsed.type) {
      case "rename":
      case "transferHost":
      case "kick":
      case "setMode":
        this.lobbyAction(ws, sender, parsed);
        return;
      default:
        // はじめる・投稿・コメント・次へ・リアクションは、ゲームの進行（#40）で受け付けるようにする
        send(ws, { type: "error", error: "この操作はまだ使えません" });
    }
  }

  /** 待機画面でだけできる操作 */
  private lobbyAction(
    ws: WebSocket,
    sender: PlayerRow,
    parsed: Extract<
      ClientMessage,
      { type: "rename" | "transferHost" | "kick" | "setMode" }
    >,
  ) {
    if (!this.inLobby()) {
      send(ws, { type: "error", error: "ゲームが始まったあとはできません" });
      return;
    }
    switch (parsed.type) {
      case "setMode":
        if (!sender.isHost) {
          send(ws, { type: "error", error: "ホストだけができます" });
          return;
        }
        this.ctx.storage.sql.exec(
          "UPDATE room SET mode = ? WHERE id = 1",
          parsed.mode,
        );
        this.broadcastState();
        return;
      case "rename":
        this.ctx.storage.sql.exec(
          "UPDATE players SET name = ? WHERE id = ?",
          parsed.name,
          sender.id,
        );
        this.broadcastState();
        return;
      case "transferHost": {
        const target = this.hostActionTarget(ws, sender, parsed.playerId);
        if (!target) return;
        this.ctx.storage.sql.exec(
          "UPDATE players SET is_host = CASE WHEN id = ? THEN 1 ELSE 0 END",
          target.id,
        );
        this.broadcastState();
        return;
      }
      case "kick": {
        const target = this.hostActionTarget(ws, sender, parsed.playerId);
        if (!target) return;
        this.deletePlayer(target, CloseCode.Kicked, "部屋から外されました");
        return;
      }
    }
  }

  /**
   * ホストだけができる操作の相手を探す。送った人がホストでない・相手が自分・相手がいないときは、
   * エラーを返して null にする
   */
  private hostActionTarget(
    ws: WebSocket,
    sender: PlayerRow,
    targetId: PlayerId,
  ): PlayerRow | null {
    if (!sender.isHost) {
      send(ws, { type: "error", error: "ホストだけができます" });
      return null;
    }
    const target = this.readPlayers().find((p) => p.id === targetId);
    if (!target || target.id === sender.id) {
      send(ws, { type: "error", error: "その参加者はいません" });
      return null;
    }
    return target;
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string) {
    try {
      ws.close(code, reason);
    } catch {
      // すでに閉じている
    }
    // 切れた人を「切断中」にして、ほかの人に知らせる
    this.broadcastState(ws);
  }

  async webSocketError(ws: WebSocket) {
    this.broadcastState(ws);
  }

  /** トークンで参加者を見分け、この接続をその参加者のものにする（再接続も同じ） */
  private hello(ws: WebSocket, token: SessionToken) {
    const player = this.findPlayerByToken(token);
    if (!player) {
      ws.close(CloseCode.InvalidSession, "この部屋の参加者ではありません");
      return;
    }
    // 同じ参加者の古い接続（別のタブなど）は閉じて、新しい接続を残す
    for (const other of this.ctx.getWebSockets()) {
      if (other !== ws && attachmentOf(other)?.playerId === player.id) {
        other.close(CloseCode.Replaced, "別の画面でつながりました");
      }
    }
    ws.serializeAttachment({ playerId: player.id } satisfies Attachment);
    this.broadcastState();
  }

  /**
   * 参加者が決まっている接続の全員に、それぞれに向けた部屋の状態を送る。
   * closing は閉じかけの接続で、つながっている人に数えない
   */
  private broadcastState(closing?: WebSocket) {
    const room = this.readRoom();
    if (!room) return;
    const sockets = this.ctx.getWebSockets().flatMap((ws) => {
      if (ws === closing) return [];
      const attachment = attachmentOf(ws);
      return attachment ? [{ ws, playerId: attachment.playerId }] : [];
    });
    const data: RoomData = {
      roomId: room.roomId,
      phase: room.phase,
      mode: room.mode,
      players: this.readPlayers(),
      connectedIds: new Set(sockets.map((s) => s.playerId)),
      // 仮: フェーズの進行・投稿・コメントは、ゲームの進行（#40）で SQLite に持つ。それまでは空
      step: 0,
      deadline: null,
      posts: [],
      comments: [],
      commentingDoneIds: new Set(),
      reveal: null,
    };
    for (const { ws, playerId } of sockets) {
      send(ws, { type: "state", state: roomStateFor(playerId, data) });
    }
  }

  // ---- SQLite ----

  private inLobby(): boolean {
    return this.readRoom()?.phase === "lobby";
  }

  /** この接続の参加者。hello の前や、消された参加者なら null */
  private senderOf(ws: WebSocket): PlayerRow | null {
    const playerId = attachmentOf(ws)?.playerId;
    if (!playerId) return null;
    return this.readPlayers().find((p) => p.id === playerId) ?? null;
  }

  private readRoom(): { roomId: RoomId; phase: Phase; mode: Mode } | null {
    const row = this.ctx.storage.sql
      .exec<RoomRow>("SELECT room_id, phase, mode FROM room WHERE id = 1")
      .toArray()[0];
    return row
      ? {
          roomId: row.room_id,
          phase: row.phase as Phase,
          mode: row.mode as Mode,
        }
      : null;
  }

  private readPlayers(): PlayerRow[] {
    return this.ctx.storage.sql
      .exec<PlayerSqlRow>(
        "SELECT id, token, name, is_host FROM players ORDER BY seq",
      )
      .toArray()
      .map(toPlayerRow);
  }

  private findPlayerByToken(token: SessionToken): PlayerRow | null {
    const row = this.ctx.storage.sql
      .exec<PlayerSqlRow>(
        "SELECT id, token, name, is_host FROM players WHERE token = ?",
        token,
      )
      .toArray()[0];
    return row ? toPlayerRow(row) : null;
  }
}

function toPlayerRow(row: PlayerSqlRow): PlayerRow {
  return {
    id: row.id,
    token: row.token,
    name: row.name,
    isHost: row.is_host === 1,
  };
}
