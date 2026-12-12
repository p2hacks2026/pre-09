import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import commentImage from "../assets/howto/comment.webp";
import postImage from "../assets/howto/post.webp";
import reactionImage from "../assets/howto/reaction.webp";
import { IN_DISCORD } from "../discord";
import { MODE_INFO, MODES, PROMPT_STYLE_LABEL } from "../modes";
import "./HowToPlay.css";

// 遊び方の本文。トップ画面の「遊び方」（screens/Top.tsx）と、Discord のヘルプ（HeaderHelpButton）の「遊び方」から、ポップアップで出す。
// 1 ページずつ横にスクロールして見る（カルーセル）。左右のボタンと、下の点でも動かせる。
// 流れはアプリの動きに合わせる。進み方やフェーズを変えたら、ここも直す。
// 制限時間や人数のような仮の値は書かない（変わったときに文がずれるため）

const { none, random, host } = PROMPT_STYLE_LABEL;

/** 後ろに文をつなぐため、文の終わりの記号がなければ「。」を足す */
function withPeriod(text: string): string {
  return /[。！？!?]$/.test(text) ? text : `${text}。`;
}

/**
 * 遊び方の手順の下に置くイラスト（チームで描いた絵）。説明の文と同じことを描いているので、読み上げない（alt は空）。
 * width・height は絵の大きさ（画面では CSS で縮める。読み込む前から場所を取っておくため）
 */
function HowToImage({
  src,
  width,
  height,
}: {
  src: string;
  width: number;
  height: number;
}) {
  return (
    <img
      className="howto-image"
      src={src}
      alt=""
      width={width}
      height={height}
      loading="lazy"
    />
  );
}

type Page = {
  /** 点の読み上げと key に使う名前 */
  name: string;
  /** 見出しの上に小さく出す言葉（「遊び方」の手順のページだけ） */
  eyebrow?: string;
  title: string;
  content: ReactNode;
};

const PAGES: Page[] = [
  {
    name: "はじめに",
    title: "はじめに",
    content: (
      <>
        <p>
          同じ写真でも、見る人によって見え方はちがう。みんなのミカタをぶつけて、自分では出なかった「！」を見つけよう。
        </p>
        {/* Discord では、同じ VC で開いた人が自動で同じ部屋に入るので、ルーム ID は使わない */}
        <p>
          {IN_DISCORD
            ? "同じボイスチャンネルでアクティビティを開いた人は、みんな同じ部屋に入るよ。最初に開いた人がホストだよ。"
            : "1 人が部屋を作って、ルーム ID か URL をみんなに送ろう。ほかの人は、URL を開くか、「ルームに参加」でルーム ID を入れるよ。"}
        </p>
      </>
    ),
  },
  {
    name: "遊び方 1",
    eyebrow: "遊び方 1",
    title: "お題が出る",
    content: (
      <p>
        お題の出し方は、ホストが「{none}」「{random}」「{host}
        」から選ぶよ。「{none}」なら、好きな写真で OK。
      </p>
    ),
  },
  {
    name: "遊び方 2",
    eyebrow: "遊び方 2",
    title: "写真を選んで、本人のコメントを書く",
    content: (
      <>
        <p>写真を 1 枚選んで、写真について、なんでも書いてみよう。</p>
        <HowToImage src={postImage} width={480} height={505} />
      </>
    ),
  },
  {
    name: "遊び方 3",
    eyebrow: "遊び方 3",
    title: "ほかの人の写真にコメントする",
    content: (
      <>
        <p>
          ほかの人の写真を 1
          枚ずつ見て、どう見えたかを書こう。気になったところを押して、そこにコメントすることもできるよ。誰が撮ったかは、まだ秘密。
        </p>
        <HowToImage src={commentImage} width={480} height={391} />
      </>
    ),
  },
  {
    name: "遊び方 4",
    eyebrow: "遊び方 4",
    title: "1 枚ずつ見せ合う",
    content: (
      <p>
        全員が書き終えるか、時間になったら、1
        枚ずつ見せ合うよ。まず撮った人と本人のコメントを発表して、そのあとみんなのコメントを
        1
        つずつ開くよ。進めるのはホスト。全部開いたら、みんなが「準備OK」を押すと、次の写真に進むよ。
      </p>
    ),
  },
  {
    name: "遊び方 5",
    eyebrow: "遊び方 5",
    title: "リアクションを送る",
    content: (
      <>
        <p>
          いいな、なるほど、と思ったら、リアクションを送ろう。押したマークが、みんなの画面にふわっと浮かぶよ。
        </p>
        {/* カジュアルだけ（CLAUDE.md の「判断の基準」の「！」） */}
        <p>
          「{MODE_INFO.casual.label}
          」では、「！」と思ったコメントの「！」を押そう。さいごに、「！」の多い順に並ぶよ。
        </p>
        <HowToImage src={reactionImage} width={480} height={474} />
      </>
    ),
  },
  {
    name: "さいごに",
    title: "さいごに",
    content: (
      <p>
        出てきたミカタを、まとめて見られるよ。ホストが「もう一度」か「ルームに戻る」を選んで、続けて遊べるよ。「もう一度」は、みんなが「準備OK」を押したらはじまるよ。
      </p>
    ),
  },
  {
    name: "モード",
    title: "モード",
    content: (
      // 説明は待機画面と同じ文を使う
      <ul className="howto-modes">
        {MODES.map((m) => (
          <li key={m}>
            <strong>{MODE_INFO[m].label}</strong>
            <p>
              {/* 制限時間がないのはアイデアハックだけ（CLAUDE.md の「フェーズの進め方」） */}
              {m === "ideahack"
                ? `${withPeriod(MODE_INFO[m].description)}時間の制限はないよ。`
                : MODE_INFO[m].description}
            </p>
          </li>
        ))}
      </ul>
    ),
  },
];

/** 動きを減らす設定なら、すっと動かさずに、すぐ切り替える */
const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

export function HowToPlay() {
  const trackRef = useRef<HTMLDivElement>(null);
  // いま見ているページ。スクロールの位置から決める（指で動かしたときも合わせるため）
  const [current, setCurrent] = useState(0);
  const last = PAGES.length - 1;

  const onScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    setCurrent(
      Math.min(
        last,
        Math.max(0, Math.round(track.scrollLeft / track.clientWidth)),
      ),
    );
  };

  const goTo = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    // 動き終わる前に続けて押しても 1 ページずつ進むよう、点は先に合わせておく
    setCurrent(i);
    track.scrollTo({ left: i * track.clientWidth, behavior: scrollBehavior() });
  };

  return (
    <div className="howto">
      <div className="howto-track" ref={trackRef} onScroll={onScroll}>
        {PAGES.map((page, i) => (
          <section
            key={page.name}
            className="howto-page"
            aria-label={`${i + 1} / ${PAGES.length}`}
          >
            {page.eyebrow && <p className="howto-eyebrow">{page.eyebrow}</p>}
            <h3>{page.title}</h3>
            {page.content}
          </section>
        ))}
      </div>
      <div className="howto-footer">
        <button
          type="button"
          className="howto-nav"
          aria-label="前へ"
          disabled={current === 0}
          onClick={() => goTo(current - 1)}
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        {/* 何ページ目か。押すとそのページに動く */}
        <div className="howto-dots">
          {PAGES.map((page, i) => (
            <button
              key={page.name}
              type="button"
              className={`howto-dot${i === current ? " current" : ""}`}
              aria-label={page.name}
              aria-current={i === current ? "step" : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
        <button
          type="button"
          className="howto-nav"
          aria-label="次へ"
          disabled={current === last}
          onClick={() => goTo(current + 1)}
        >
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
