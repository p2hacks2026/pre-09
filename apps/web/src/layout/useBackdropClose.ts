import { type MouseEvent, useRef } from "react";

/** <dialog> の外側（暗くしたところ）を押したかどうか */
function isOutside(e: MouseEvent<HTMLDialogElement>) {
  // 外側を押すと、イベントは <dialog> 自身に届く。中の余白を押したときも <dialog> 自身に届くので、位置でも確かめる
  if (e.target !== e.currentTarget) return false;
  const r = e.currentTarget.getBoundingClientRect();
  return (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  );
}

/**
 * <dialog> のポップアップを、外側を押したら閉じるようにする。返り値を <dialog> にそのまま渡す。
 * 押し始めも外側だったときだけ閉じる（中の入力欄で文字を選んでいて、外側で指を離したときに閉じないように）
 */
export function useBackdropClose(close: () => void) {
  const pressedOutside = useRef(false);
  return {
    onPointerDown: (e: MouseEvent<HTMLDialogElement>) => {
      pressedOutside.current = isOutside(e);
    },
    onClick: (e: MouseEvent<HTMLDialogElement>) => {
      if (pressedOutside.current && isOutside(e)) close();
      pressedOutside.current = false;
    },
  };
}
