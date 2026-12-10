import { Search } from "lucide-react";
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
};

/** 開かれたコメント 1 件（ひっくり返しと結果で使う） */
export function CommentCard({
  name,
  avatar,
  avatarUrl,
  text,
  pointed,
  big,
}: Props) {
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
    </div>
  );
}
