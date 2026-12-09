import { AVATAR_COUNT } from "@repo/shared";
import a01 from "../assets/avatars/01.webp";
import a02 from "../assets/avatars/02.webp";
import a03 from "../assets/avatars/03.webp";
import a04 from "../assets/avatars/04.webp";
import a05 from "../assets/avatars/05.webp";
import a06 from "../assets/avatars/06.webp";

// 参加者のアバターのイラスト。番号はサーバーが参加したときに選ぶ（同じ部屋の中では重ならない）。
// 元の絵（2048px の PNG）を、絵のまわりで正方形に切り抜き、128px の WebP にしたもの
const AVATARS: readonly string[] = [a01, a02, a03, a04, a05, a06];

if (AVATARS.length !== AVATAR_COUNT) {
  console.warn("アバターのイラストの数が AVATAR_COUNT と合っていません");
}

type Props = {
  /** アバターの番号（Player の avatar） */
  index: number;
  /** 大きさ（px）。ふだんは 28 */
  size?: number;
  className?: string;
};

/** 参加者のアバター。名前と一緒に出すので、読み上げでは読まない */
export function Avatar({ index, size = 28, className }: Props) {
  return (
    <img
      src={AVATARS[index] ?? AVATARS[0]}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={className ? `avatar ${className}` : "avatar"}
      draggable={false}
    />
  );
}
