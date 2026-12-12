import { describe, expect, it } from "vitest";
import { editRoomIdInput, roomIdFromPath, roomUrl } from "./room";

describe("editRoomIdInput", () => {
  it("途中に打った数字で、カーソルの後ろの数字を上書きする", () => {
    // "482915" の 2 桁目の前で 7 を打った
    expect(editRoomIdInput("4782915", 2, 6)).toEqual({
      value: "472915",
      caret: 2,
    });
  });

  it("6 桁そろっていなければ、そのまま差し込む", () => {
    expect(editRoomIdInput("48715", 3, 4)).toEqual({
      value: "48715",
      caret: 3,
    });
  });

  it("6 桁そろったあとで末尾に打った数字は入れない", () => {
    expect(editRoomIdInput("4829157", 7, 6)).toEqual({
      value: "482915",
      caret: 6,
    });
  });

  it("末尾に 6 桁を貼り付けたら、貼り付けたほうにする", () => {
    expect(editRoomIdInput("482915123456", 12, 6)).toEqual({
      value: "123456",
      caret: 6,
    });
  });

  it("全角の数字と、数字でない文字を直し、カーソルもずらす", () => {
    expect(editRoomIdInput("48 ２", 4, 2)).toEqual({ value: "482", caret: 3 });
  });

  it("消したときは、そのまま", () => {
    expect(editRoomIdInput("48915", 2, 6)).toEqual({
      value: "48915",
      caret: 2,
    });
  });
});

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
