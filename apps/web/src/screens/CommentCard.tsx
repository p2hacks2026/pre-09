type Props = {
  /** 書いた人の名前 */
  name: string;
  text: string;
  /** ひっくり返しで、いま開いたコメントを大きく出すとき */
  big?: boolean;
};

/** 開かれたコメント 1 件（ひっくり返しと結果で使う） */
export function CommentCard({ name, text, big }: Props) {
  return (
    <div className={big ? "comment big appear" : "comment"}>
      <span className="avatar" aria-hidden="true">
        {name.slice(0, 1)}
      </span>
      <div className="comment-body">
        <div className="comment-who">{name}</div>
        {text}
      </div>
    </div>
  );
}
