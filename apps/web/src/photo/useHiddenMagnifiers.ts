import type { CommentId } from "@repo/shared";
import { useState } from "react";

/**
 * ひっくり返しと結果で、写真の上に出さないことにした虫眼鏡（コメントの ID）。
 * はじめは全部出す。切り替えは自分の画面だけで、サーバーにもほかの人の画面にも送らない
 */
export function useHiddenMagnifiers() {
  const [hidden, setHidden] = useState<ReadonlySet<CommentId>>(() => new Set());
  const toggle = (id: CommentId) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return { hidden, toggle };
}
