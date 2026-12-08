import { RoomStateSchema } from "@repo/shared";
import { describe, expect, it } from "vitest";
import { type RoomData, roomStateFor } from "./roomState";

const room: RoomData = {
  roomId: "482915",
  phase: "lobby",
  players: [
    { id: "p1", token: "secret-token-1", name: "あおい", isHost: true },
    { id: "p2", token: "secret-token-2", name: "はると", isHost: false },
    { id: "p3", token: "secret-token-3", name: "ゆい", isHost: false },
  ],
  connectedIds: new Set(["p1", "p3"]),
};

describe("roomStateFor", () => {
  it("トークンを、本人あての状態にもほかの人あての状態にも含めない", () => {
    for (const viewer of ["p1", "p2", "p3"]) {
      const json = JSON.stringify(roomStateFor(viewer, room));
      expect(json).not.toContain("secret-token");
      expect(json).not.toContain("token");
    }
  });

  it("参加者を参加した順のまま、名前・ホストか・つながっているかを付けて返す", () => {
    expect(roomStateFor("p2", room).players).toEqual([
      { id: "p1", name: "あおい", isHost: true, connected: true },
      { id: "p2", name: "はると", isHost: false, connected: false },
      { id: "p3", name: "ゆい", isHost: false, connected: true },
    ]);
  });

  it("サーバーが送るメッセージのスキーマに合う", () => {
    expect(RoomStateSchema.safeParse(roomStateFor("p1", room)).success).toBe(
      true,
    );
  });
});
