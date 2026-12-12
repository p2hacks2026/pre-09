import type { CommentId, Photo, PlayerId, RoomState } from "@repo/shared";
import { exclaimTint, mostExclaimed } from "../exclaim";
import { loadRoomPhoto } from "../photo/RoomPhoto";
import type { Room } from "../room";
import type { CardPerson, CardPhoto } from "./viewpointCard";

// 部屋の状態から、視点カード（viewpointCard.ts）に載せる中身を作る。
// 結果画面の保存と、Discord の VC のチャットに送るまとめ画像で使う

/** 撮った人・コメントを書いた人。結果のあいだに抜けた人の写真とコメントも残るので、抜けた人からも探す */
export function personOf(
  roomState: RoomState | null,
  id: PlayerId | null,
): CardPerson {
  const p = [
    ...(roomState?.players ?? []),
    ...(roomState?.leftPlayers ?? []),
  ].find((p) => p.id === id);
  return {
    name: p?.name ?? "？",
    avatar: p?.avatar ?? 0,
    avatarUrl: p?.avatarUrl ?? null,
  };
}

/** 1 件のコメントに「！」をつけられる人の数（書いた本人を除く。抜けた人がつけた分も残るので、抜けた人も数える） */
export function exclaimersOf(roomState: RoomState | null): number {
  return (
    (roomState?.players.length ?? 0) + (roomState?.leftPlayers.length ?? 0) - 1
  );
}

/** 写真 1 枚ぶんのカードの中身。hidden のコメントの虫眼鏡は描かない */
export async function toCardPhoto(
  room: Room,
  roomState: RoomState | null,
  photo: Photo,
  hidden: ReadonlySet<CommentId> = new Set(),
): Promise<CardPhoto> {
  const top = mostExclaimed(photo.comments);
  const exclaimers = exclaimersOf(roomState);
  return {
    photoUrl: await loadRoomPhoto(room, photo.id),
    author: personOf(roomState, photo.authorId),
    reason: photo.reason ?? "",
    comments: photo.comments.map((c) => ({
      ...personOf(roomState, c.authorId),
      text: c.text,
      point: c.point,
      showMagnifier: !hidden.has(c.id),
      exclamations: c.exclamations,
      tint: exclaimTint(c.exclamations ?? 0, exclaimers),
      top: top.has(c.id),
    })),
  };
}
