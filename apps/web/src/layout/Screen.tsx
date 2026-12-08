import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** 画面の下に固定する主なボタン（次へ・投稿する など） */
  actions?: ReactNode;
};

/**
 * 1 つの画面。主なボタンは画面の下に固定し、中身だけがスクロールする。
 * スマホでは中身が 1 画面に収まるように作る。縦の短い端末（iPhone SE など）や結果画面では、中身だけスクロールしてよい。
 */
export function Screen({ children, actions }: Props) {
  return (
    <>
      <div className="screen-body">{children}</div>
      {actions && <div className="screen-actions">{actions}</div>}
    </>
  );
}
