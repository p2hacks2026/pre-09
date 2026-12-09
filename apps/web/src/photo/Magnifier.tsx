import type { CommentPoint } from "@repo/shared";
import { Search } from "lucide-react";
import type { CSSProperties } from "react";
import { Avatar } from "../avatar/Avatar";

// 写真の一部分へのコメントで、写真の上に置く虫眼鏡。
// 仮: 虫眼鏡の絵は、あとで画像ファイルにする。それまでは Lucide のアイコン（Search）を使う。
// 画像にするときは、この部品の中だけを差し替える（レンズの中心が、置いた場所に来るようにする）

type Props = {
  /** 置いた場所（写真の幅・高さに対する割合） */
  point: CommentPoint;
  /** 書いた人のアバター。どのコメントの虫眼鏡か分かるように、柄の先に小さく出す */
  avatar?: number;
  /** ふわっと出す */
  appear?: boolean;
};

/** 写真の上の虫眼鏡。写真の枠（RoomPhoto の .room-photo-box）の中に置く */
export function Magnifier({ point, avatar, appear }: Props) {
  return (
    <span
      className={appear ? "magnifier appear-fade" : "magnifier"}
      style={
        { left: `${point.x * 100}%`, top: `${point.y * 100}%` } as CSSProperties
      }
      aria-hidden="true"
    >
      <Search
        size={36}
        strokeWidth={2.5}
        fill="rgb(255 255 255 / 0.35)"
        className="magnifier-icon"
      />
      {avatar !== undefined && (
        <Avatar index={avatar} size={20} className="magnifier-avatar" />
      )}
    </span>
  );
}
