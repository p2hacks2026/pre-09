import { describe, expect, it } from "vitest";
import { roomIdFromPath, roomUrl } from "./room";

describe("roomIdFromPath", () => {
  it("ルームの URL のパスから、ルーム ID を読む", () => {
    expect(roomIdFromPath("/room/482915")).toBe("482915");
    expect(roomIdFromPath("/room/482915/")).toBe("482915");
  });

  it("コピーする URL から、同じルーム ID を読める", () => {
    const url = new URL(roomUrl("482915", "https://example.com"));
    expect(roomIdFromPath(url.pathname)).toBe("482915");
  });

  it("ルームの URL でなければ null", () => {
    expect(roomIdFromPath("/")).toBeNull();
    expect(roomIdFromPath("/terms")).toBeNull();
    expect(roomIdFromPath("/room/")).toBeNull();
    expect(roomIdFromPath("/room/482915/x")).toBeNull();
  });

  it("ルーム ID の形でなければ null（桁が違う・0 から始まる・Discord の部屋）", () => {
    expect(roomIdFromPath("/room/48291")).toBeNull();
    expect(roomIdFromPath("/room/4829155")).toBeNull();
    expect(roomIdFromPath("/room/082915")).toBeNull();
    expect(roomIdFromPath(`/room/d${"0".repeat(32)}`)).toBeNull();
  });
});
