import type { PostId } from "@repo/shared";
import { ImageOff } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchPhoto } from "../api";
import type { Room } from "../room";

// 部屋の写真を、サーバーからトークンを付けて受け取って出す（<img src> に API の URL を入れると、トークンを送れないため）。
// 投稿 ID は写真を選び直すたびに変わり、同じ ID の写真は変わらないので、一度受け取った写真は object URL のまま覚えておく。
// コメント → ひっくり返し → 結果と画面が変わっても、読み込み直さずにすぐ出せる

/** 投稿 ID ごとの、写真の object URL */
const cache = new Map<string, Promise<string>>();

function loadPhoto(room: Room, postId: PostId): Promise<string> {
  const key = `${room.roomId}/${postId}`;
  let url = cache.get(key);
  if (!url) {
    url = fetchPhoto(room, postId).then((blob) => URL.createObjectURL(blob));
    // 読み込めなかったら覚えず、次に出すときにもう一度受け取る
    url.catch(() => cache.delete(key));
    cache.set(key, url);
  }
  return url;
}

/** 覚えている写真を全部捨てる。部屋から出たときに呼ぶ */
export function clearRoomPhotos() {
  for (const url of cache.values()) {
    url.then(
      (u) => URL.revokeObjectURL(u),
      () => {},
    );
  }
  cache.clear();
}

type Props = {
  room: Room;
  postId: PostId;
  alt: string;
  /** 写真の枠の大きさを変えるクラス（room-photo の後ろに付ける） */
  className?: string;
};

type Loaded = { postId: PostId; url: string } | { postId: PostId; error: true };

/** 部屋の写真。切り取らず、全体が見えるように出す */
export function RoomPhoto({ room, postId, alt, className }: Props) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const { roomId, token, playerId } = room;

  useEffect(() => {
    let active = true;
    loadPhoto({ roomId, token, playerId }, postId).then(
      (url) => active && setLoaded({ postId, url }),
      () => active && setLoaded({ postId, error: true }),
    );
    return () => {
      active = false;
    };
  }, [roomId, token, playerId, postId]);

  // 前の写真の読み込みの結果は使わない
  const current = loaded?.postId === postId ? loaded : null;
  return (
    <div className={`room-photo${className ? ` ${className}` : ""}`}>
      {current && "url" in current ? (
        <img src={current.url} alt={alt} className="room-photo-image" />
      ) : current ? (
        <p className="room-photo-message with-icon">
          <ImageOff size={18} aria-hidden="true" />
          写真を読み込めませんでした
        </p>
      ) : (
        <p className="room-photo-message">写真を読み込んでいます…</p>
      )}
    </div>
  );
}
