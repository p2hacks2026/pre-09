import type { CommentPoint, PostId } from "@repo/shared";
import { ImageOff } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { fetchPhoto } from "../api";
import type { Room } from "../room";
import { MAGNIFIER_BASE_SIZE } from "./magnifierArt";
import "./RoomPhoto.css";

// 部屋の写真を、サーバーからトークンを付けて受け取って出す（<img src> に API の URL を入れると、トークンを送れないため）。
// 投稿 ID は写真を選び直すたびに変わり、同じ ID の写真は変わらないので、一度受け取った写真は object URL のまま覚えておく。
// コメント → ひっくり返し → 結果と画面が変わっても、読み込み直さずにすぐ出せる

/** 投稿 ID ごとの、写真の object URL */
const cache = new Map<string, Promise<string>>();

/** 部屋の写真を受け取り、object URL を返す（一度受け取った写真は覚えておく）。画像に描くときにも使う */
export function loadRoomPhoto(room: Room, postId: PostId): Promise<string> {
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
  /** 写真の上に重ねるもの（虫眼鏡など）。写真の絵と同じ大きさの箱の中に置くので、割合（%）で位置を決められる */
  children?: ReactNode;
  /** 渡すと、写真を押せるようにし、虫眼鏡を置く場所（レンズの真ん中。写真の幅・高さに対する割合）を受け取る */
  onPick?: (point: Pick<CommentPoint, "x" | "y">) => void;
  /**
   * 押した場所（指・カーソルがつかむ柄の先）から、置く場所（レンズの真ん中）までのずれ
   * （虫眼鏡の基準の大きさのときの px。magnifierArt.ts の tipToLens）。置く場所は写真の中に収める
   */
  pickOffset?: { x: number; y: number };
  /** 写真を押せるときの、読み上げ用の説明 */
  pickLabel?: string;
};

/** 押した場所を、写真の幅・高さに対する割合にする（小数 4 桁まで） */
const toRatio = (v: number) =>
  Math.round(Math.min(1, Math.max(0, v)) * 1e4) / 1e4;

/**
 * 押した場所（柄の先）から、虫眼鏡を置く場所（レンズの真ん中）を、写真の幅・高さに対する割合で出す。
 * レンズの真ん中が写真の外に出るところは、端に寄せる（柄の先は写真の外に出てよいので、レンズは写真の端まで届く）。
 * offset は柄の先からレンズの真ん中までのずれ。虫眼鏡は写真の大きさに合わせて大きさを変えるので、写真の大きさで換算する
 */
function pointIn(
  el: HTMLElement,
  clientX: number,
  clientY: number,
  offset: { x: number; y: number },
): Pick<CommentPoint, "x" | "y"> | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  const unit = (r.width + r.height) / MAGNIFIER_BASE_SIZE;
  return {
    x: toRatio((clientX - r.left + offset.x * unit) / r.width),
    y: toRatio((clientY - r.top + offset.y * unit) / r.height),
  };
}

const NO_OFFSET = { x: 0, y: 0 };

type Loaded = { postId: PostId; url: string } | { postId: PostId; error: true };

/**
 * 部屋の写真。切り取らず、全体が見えるように出す。
 * 写真の絵とぴったり同じ大きさの箱（.room-photo-box）を枠の真ん中に置き、虫眼鏡などはその箱の中に重ねる
 */
export function RoomPhoto({
  room,
  postId,
  alt,
  className,
  children,
  onPick,
  pickOffset = NO_OFFSET,
  pickLabel,
}: Props) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // 写真の縦横比（幅 / 高さ）。読み込めるまでは分からない
  const [aspect, setAspect] = useState<{ postId: PostId; ratio: number }>();
  const { roomId, token, playerId } = room;

  useEffect(() => {
    let active = true;
    loadRoomPhoto({ roomId, token, playerId }, postId).then(
      (url) => active && setLoaded({ postId, url }),
      () => active && setLoaded({ postId, error: true }),
    );
    return () => {
      active = false;
    };
  }, [roomId, token, playerId, postId]);

  // 前の写真の読み込みの結果は使わない
  const current = loaded?.postId === postId ? loaded : null;
  const ratio = aspect?.postId === postId ? aspect.ratio : null;
  return (
    <div className={`room-photo${className ? ` ${className}` : ""}`}>
      {current && "url" in current ? (
        <div
          className="room-photo-box"
          style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined}
        >
          <img
            src={current.url}
            alt={alt}
            className="room-photo-image"
            draggable={false}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalHeight > 0) {
                setAspect({
                  postId,
                  ratio: img.naturalWidth / img.naturalHeight,
                });
              }
            }}
          />
          {onPick && (
            // 押したらすぐ、カーソル・指の指すところに虫眼鏡を置き、押したまま動かすと虫眼鏡もついてくる（ドラッグ）。
            // 離したところに置いたままにする。マウスでも指でも同じ（写真の上では、CSS でスクロールを止めている）。
            // キーボードで押したとき（detail が 0）は、真ん中に置く
            <button
              type="button"
              className="room-photo-pick"
              aria-label={pickLabel}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                // 押したまま写真の外に出ても、ついてくるようにする
                e.currentTarget.setPointerCapture(e.pointerId);
                const p = pointIn(
                  e.currentTarget,
                  e.clientX,
                  e.clientY,
                  pickOffset,
                );
                if (p) onPick(p);
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const p = pointIn(
                  e.currentTarget,
                  e.clientX,
                  e.clientY,
                  pickOffset,
                );
                if (p) onPick(p);
              }}
              onClick={(e) => {
                // マウス・指は、押したときとドラッグで置いている（離したあとの click では置き直さない）
                if (e.detail === 0) onPick({ x: 0.5, y: 0.5 });
              }}
            />
          )}
          {children}
        </div>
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
