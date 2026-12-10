import type { CommentPoint } from "@repo/shared";
import type { CSSProperties } from "react";
import magnifierUrl from "../assets/magnifier.webp";
import { Avatar } from "../avatar/Avatar";
import "./Magnifier.css";

// 写真の一部分へのコメントで、写真の上に置く虫眼鏡。
// 絵はチームで描いたイラスト（src/assets/magnifier.webp）。レンズの中心が置いた場所に来るよう、
// Magnifier.css の .magnifier でずらしている。絵を描き直したら、そこの割合も直す

type Props = {
  /** 置いた場所（写真の幅・高さに対する割合） */
  point: CommentPoint;
  /** 書いた人のアバター。どのコメントの虫眼鏡か分かるように、柄の先に小さく出す */
  avatar?: number;
  /** 書いた人の Discord のアイコン（Discord の部屋だけ） */
  avatarUrl?: string | null;
  /** ふわっと出す */
  appear?: boolean;
};

/** 写真の上の虫眼鏡。写真の枠（RoomPhoto の .room-photo-box）の中に置く */
export function Magnifier({ point, avatar, avatarUrl, appear }: Props) {
  return (
    <span
      className={appear ? "magnifier appear-fade" : "magnifier"}
      style={
        { left: `${point.x * 100}%`, top: `${point.y * 100}%` } as CSSProperties
      }
      aria-hidden="true"
    >
      <img
        src={magnifierUrl}
        alt=""
        draggable={false}
        className="magnifier-icon"
      />
      {avatar !== undefined && (
        <Avatar
          index={avatar}
          url={avatarUrl}
          size={20}
          className="magnifier-avatar"
        />
      )}
    </span>
  );
}
