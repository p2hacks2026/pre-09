import type { CommentPoint } from "@repo/shared";
import type { CSSProperties } from "react";
import { Avatar } from "../avatar/Avatar";
import "./Magnifier.css";
import { AVATAR_MAGNIFIER_ART, PLAIN_MAGNIFIER_ART } from "./magnifierArt";

// 写真の一部分へのコメントで、写真の上に置く虫眼鏡。
// 絵はチームで描いたイラスト。ふだんは、書いた人のアバターが虫眼鏡を持っている絵
// （src/assets/avatars_magnifier/01〜06.webp。番号はアバター（src/assets/avatars）と同じ）を出す。
// Discord のアイコンがある人は、イラストのアバターでは誰か分からないので、虫眼鏡だけの絵
// （src/assets/magnifier.webp）を出し、柄の先にアイコンを小さく出す。
// レンズの真ん中が置いた場所に来るよう、Magnifier.css でずらしている（置くときに指でつかむのは柄の先）。絵を描き直したら、そこの割合と、
// 画像に描くときの形（magnifierArt.ts）も直す

type Props = {
  /** 置いた場所（レンズの真ん中。写真の幅・高さに対する割合）と大きさ */
  point: CommentPoint;
  /** 書いた人のアバター。どのコメントの虫眼鏡か分かるように、そのアバターが虫眼鏡を持っている絵を出す */
  avatar?: number;
  /** 書いた人の Discord のアイコン（Discord の部屋だけ）。あれば、虫眼鏡の柄の先に小さく出す */
  avatarUrl?: string | null;
  /** ふわっと出す */
  appear?: boolean;
};

/** 写真の上の虫眼鏡。写真の枠（RoomPhoto の .room-photo-box）の中に置く */
export function Magnifier({ point, avatar, avatarUrl, appear }: Props) {
  const character =
    avatar !== undefined && !avatarUrl
      ? AVATAR_MAGNIFIER_ART[avatar]
      : undefined;
  const classes = [
    "magnifier",
    // 大きさ（小・中・大）は Magnifier.css で変える
    `magnifier-${point.size}`,
    character ? "magnifier-character" : "",
    appear ? "appear-fade" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <span
      className={classes}
      style={
        { left: `${point.x * 100}%`, top: `${point.y * 100}%` } as CSSProperties
      }
      aria-hidden="true"
    >
      <img
        src={character ?? PLAIN_MAGNIFIER_ART}
        alt=""
        draggable={false}
        className="magnifier-icon"
      />
      {!character && avatar !== undefined && (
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
