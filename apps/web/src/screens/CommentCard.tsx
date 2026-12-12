import { Eye, EyeOff, Search } from "lucide-react";
import type { CSSProperties } from "react";
import bikkuriMark from "../assets/comment-marks/bikkuri.webp";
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
  /** ひっくり返しで、アバターの右に「！」の絵を置く（飾り。カジュアルの「！」のボタンや数とは別のもの） */
  bikkuri?: boolean;
  /** 写真の上に、このコメントの虫眼鏡を出しているか */
  magnifierVisible?: boolean;
  /**
   * 渡すと、写真の一部分へのコメントのカードの右端に、虫眼鏡を出すか隠すかを切り替えるボタンを出す。
   * 切り替えは自分の画面だけで、ほかの人の画面には伝えない
   */
  onToggleMagnifier?: () => void;
  /** ひっくり返しで、自分がこのコメントに「！」をつけたか */
  exclaimed?: boolean;
  /** 渡すと、カードの右端に「！」をつけるボタンを出す。もう一度押すと取り消す（カジュアルのひっくり返しだけ） */
  onExclaim?: (on: boolean) => void;
  /** サーバーとつながっていないあいだは、「！」のボタンを押せない */
  exclaimDisabled?: boolean;
  /**
   * ついた「！」の数（全員ぶん。0 も出す）。「！」のないモードと、ひっくり返しで 1 件ずつ開いているあいだは null で、出さない。
   * 「！」のボタンがあればボタンの下に、なければ（自分のコメント・観戦・結果）しるしの下に出す
   */
  exclamations?: number | null;
  /** 結果で、カードに敷くオレンジの濃さ（exclaim.ts の exclaimTint） */
  tint?: number;
  /** 結果で、その写真の中で「！」が一番多いコメント。オレンジの枠にする */
  mostExclaimed?: boolean;
};

/** 開かれたコメント 1 件（ひっくり返しと結果で使う） */
export function CommentCard({
  name,
  avatar,
  avatarUrl,
  text,
  pointed,
  big,
  bikkuri,
  magnifierVisible = true,
  onToggleMagnifier,
  exclaimed = false,
  onExclaim,
  exclaimDisabled,
  exclamations = null,
  tint = 0,
  mostExclaimed,
}: Props) {
  const toggleLabel = magnifierVisible
    ? "写真の上の虫眼鏡を隠す"
    : "写真の上に虫眼鏡を出す";
  const exclaimTitle = exclaimed ? "「！」を取り消す" : "「！」をつける";
  return (
    <div
      className={`comment${big ? " big appear" : ""}${tint > 0 ? " tinted" : ""}${mostExclaimed ? " most-exclaimed" : ""}`}
      style={
        tint > 0 ? ({ "--tint": `${tint * 100}%` } as CSSProperties) : undefined
      }
    >
      <Avatar index={avatar} url={avatarUrl} />
      {bikkuri && (
        <img
          src={bikkuriMark}
          alt=""
          width={61}
          height={144}
          className="comment-mark"
          draggable={false}
        />
      )}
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
      {onExclaim && (
        <button
          type="button"
          className={exclaimed ? "comment-exclaim on" : "comment-exclaim"}
          aria-label={`${exclaimTitle}（いま ${exclamations ?? 0} 個）`}
          title={exclaimTitle}
          disabled={exclaimDisabled}
          onClick={() => onExclaim(!exclaimed)}
        >
          <span className="comment-exclaim-mark">！</span>
          {exclamations}
        </button>
      )}
      {!onExclaim && exclamations !== null && (
        <span
          className={
            exclamations > 0
              ? "comment-exclamations"
              : "comment-exclamations none"
          }
          role="img"
          aria-label={`「！」が ${exclamations} 個`}
        >
          <span className="comment-exclamations-mark">！</span>
          {exclamations}
        </span>
      )}
    </div>
  );
}
