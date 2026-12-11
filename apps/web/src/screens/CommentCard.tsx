import { Eye, EyeOff, Search } from "lucide-react";
import { Avatar } from "../avatar/Avatar";
import "./CommentCard.css";

type Props = {
  /** 書いた人の名前 */
  name: string;
  /** 書いた人のアバターの番号 */
  avatar: number;
  /** 書いた人の Discord のアイコン（Discord の部屋だけ） */
  avatarUrl?: string | null;
  text: string;
  /** 写真の一部分へのコメントか。そうなら、虫眼鏡のしるしを付ける */
  pointed?: boolean;
  /** ひっくり返しで、いま開いたコメントを大きく出すとき */
  big?: boolean;
  /** 写真の上に、このコメントの虫眼鏡を出しているか */
  magnifierVisible?: boolean;
  /**
   * 渡すと、写真の一部分へのコメントのカードの右端に、虫眼鏡を出すか隠すかを切り替えるボタンを出す。
   * 切り替えは自分の画面だけで、ほかの人の画面には伝えない
   */
  onToggleMagnifier?: () => void;
};

/** 開かれたコメント 1 件（ひっくり返しと結果で使う） */
export function CommentCard({
  name,
  avatar,
  avatarUrl,
  text,
  pointed,
  big,
  magnifierVisible = true,
  onToggleMagnifier,
}: Props) {
  const toggleLabel = magnifierVisible
    ? "写真の上の虫眼鏡を隠す"
    : "写真の上に虫眼鏡を出す";
  return (
    <div className={big ? "comment big appear" : "comment"}>
      <Avatar index={avatar} url={avatarUrl} />
      <div className="comment-body">
        <div className="comment-who">
          {name}
          {pointed && (
            <span className="comment-pointed">
              <Search size={11} aria-hidden="true" />
              一部分
            </span>
          )}
        </div>
        {text}
      </div>
      {pointed && onToggleMagnifier && (
        <button
          type="button"
          className={
            magnifierVisible
              ? "comment-magnifier-toggle"
              : "comment-magnifier-toggle off"
          }
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={onToggleMagnifier}
        >
          {magnifierVisible ? (
            <Eye size={20} aria-hidden="true" />
          ) : (
            <EyeOff size={20} aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
