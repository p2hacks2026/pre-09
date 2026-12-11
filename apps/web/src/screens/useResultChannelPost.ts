import { PHOTO_MAX_BYTES, type Photo, type RoomState } from "@repo/shared";
import { useEffect, useRef } from "react";
import { fetchPhoto, postResultImages } from "../api";
import { composeMagnifierPhoto } from "../photo/drawImage";
import { loadRoomPhoto } from "../photo/RoomPhoto";
import type { Room } from "../room";

/**
 * Discord の部屋で結果（result）に進んだら、ホストの画面で、写真ごとに虫眼鏡を重ねた画像を作り、サーバーに送る。
 * サーバーは、その画像とコメントの文を、1 つのメッセージにまとめて VC のチャットに送る（ルートの CLAUDE.md の「Discord Activity」）。
 * 虫眼鏡は、目のボタンで隠したものも全部描く（隠すのは自分の画面だけのため）。
 * 送れなくてもゲームは止めない。同じゲームで 2 回送らないよう、サーバーでも確かめる
 * （ホストが閉じて、ほかの人がホストになったときは、その人の画面から送る）
 */
export function useResultChannelPost(
  room: Room,
  roomState: RoomState | null,
  isHost: boolean,
) {
  const discord = roomState?.discord;
  const enabled =
    isHost &&
    roomState?.phase === "result" &&
    !roomState.watching &&
    discord?.canPost === true &&
    discord.postToChannel &&
    discord.botInGuild !== false &&
    roomState.photos.length > 0;
  // 同じ結果で 2 回作らない（部屋の状態が届くたびに呼ばれるため）。「もう一度」で結果が変われば、また送る
  const sentFor = useRef<string | null>(null);
  const photos = roomState?.photos;
  const key = photos?.map((p) => p.id).join(",") ?? "";

  useEffect(() => {
    if (!enabled || !photos || sentFor.current === key) return;
    sentFor.current = key;
    void (async () => {
      try {
        // 抜けた人のコメントの虫眼鏡も描く
        const players = [
          ...(roomState?.players ?? []),
          ...(roomState?.leftPlayers ?? []),
        ];
        // 写真に虫眼鏡を重ねた画像。作れなかったとき・大きすぎたときは、もとの写真を送る
        const imageOf = async (photo: Photo): Promise<Blob> => {
          const marks = photo.comments.flatMap((c) => {
            const author = players.find((p) => p.id === c.authorId);
            return c.point
              ? [
                  {
                    point: c.point,
                    avatar: author?.avatar ?? 0,
                    avatarUrl: author?.avatarUrl ?? null,
                  },
                ]
              : [];
          });
          try {
            const url = await loadRoomPhoto(room, photo.id);
            const image = await composeMagnifierPhoto(url, marks);
            if (image.size <= PHOTO_MAX_BYTES) return image;
          } catch (e) {
            console.error("写真に虫眼鏡を重ねた画像を作れませんでした", e);
          }
          return fetchPhoto(room, photo.id);
        };
        const images = await Promise.all(
          photos.map(async (photo) => ({
            postId: photo.id,
            image: await imageOf(photo),
          })),
        );
        await postResultImages(room, images);
      } catch (e) {
        console.error("VC のチャットに送る画像を送れませんでした", e);
      }
    })();
  }, [enabled, photos, key, room, roomState?.players, roomState?.leftPlayers]);
}
