import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import commentImage from "../assets/howto/comment.webp";
import postImage from "../assets/howto/post.webp";
import reactionImage from "../assets/howto/reaction.webp";
import selectImage from "../assets/howto/select.webp";
import logo from "../assets/logo.webp";
import promptIntroImage from "../assets/prompt-intro.webp";
import { IN_DISCORD } from "../discord";
import { MODE_INFO, MODES, PROMPT_STYLE_LABEL } from "../modes";
import "./HowToPlay.css";

// 遊び方の本文。トップ画面の「遊び方」（screens/Top.tsx）と、Discord のヘルプ（HeaderHelpButton）の「遊び方」から、ポップアップで出す。
// 1 ページずつ横にスクロールして見る（カルーセル）。左右のボタンと、下の点でも動かせる。
// 流れはアプリの動きに合わせる。進み方やフェーズを変えたら、ここも直す。
// 制限時間や人数のような仮の値は書かない（変わったときに文がずれるため）

const { none, random, host } = PROMPT_STYLE_LABEL;

/**
 * 遊び方の本文の下に置くイラスト（チームで描いた絵・ロゴ）。説明の文と同じことを描いているので、読み上げない（alt は空）。
 * width・height は絵の大きさ（画面では CSS で縮める。読み込む前から場所を取っておくため）
 */
function HowToImage({
  src,
  width,
  height,
  centered = false,
}: {
  src: string;
  width: number;
  height: number;
  /** 文の下に残った高さのまん中に置く（ロゴのような、低い絵のとき） */
  centered?: boolean;
}) {
  return (
    <img
      className={`howto-image${centered ? " centered" : ""}`}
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

/** 本文の中で、画面のボタンの名前を、実物のボタンと同じ色の札にして出す（ふつうはオレンジ、枠だけのボタンは枠だけ） */
function ButtonLabel({
  children,
  ghost = false,
}: {
  children: ReactNode;
  /** 実物が枠だけのボタン（.btn.ghost。「ルームに戻る」など）なら、札も枠だけにする */
  ghost?: boolean;
}) {
  return (
    <span className={`howto-button-label${ghost ? " ghost" : ""}`}>
      {children}
    </span>
  );
}

/** 「モードの説明」のページに出す、モードごとの説明（待機画面の説明より少しくわしく書く） */
const MODE_HOWTO: Record<(typeof MODES)[number], ReactNode> = {
  casual: (
    <>
      友達などと気軽に遊べるモード。
      <br />
      新しいミカタをくれたコメントに「！」を送ろう。
    </>
  ),
  icebreak: "はじめましての人どうしや、グループワークの前に向けたモード。",
  // 写真を出すのはホストだけで、制限時間もない（CLAUDE.md の「ホスト・人数・名前・モード」「フェーズの進め方」）
  ideahack: (
    <>
      ホストが選んだ 1 枚の写真に、みんなでアイデアを出し合うモード。
      <br />
      時間の制限はないよ
    </>
  ),
};

const PAGES: Page[] = [
  {
    name: "ミカタ！とは",
    title: "ミカタ！とは",
    content: (
      <>
        <p>
          同じ写真でも、見る人によって見方はちがう。
          <br />
          ミカタ！はみんなの見方を知って、自分の新たな「！」を見つけられるコミュニケーションツールだよ。
        </p>
        <HowToImage src={logo} width={800} height={320} centered />
      </>
    ),
  },
  {
    name: "はじめカタ！",
    title: "はじめカタ！",
    content: IN_DISCORD ? (
      // Discord では、同じ VC で開いた人が自動で同じ部屋に入るので、ルーム ID は使わない
      <p>
        同じボイスチャンネルでアクティビティを開いた人は、みんな同じルームに入るよ。
        <br />
        最初に開いた人がホストになり、モードの決定や進行ができるよ。
      </p>
    ) : (
      <>
        <h4>ルームを作成</h4>
        <p>
          <ButtonLabel>ルームを作成</ButtonLabel>を押して、6 桁のルーム ID か
          URL をみんなに教えよう。
          <br />
          ルームを作成した人がホストになり、モードの決定や進行ができるよ。
        </p>
        <h4>ルームに参加</h4>
        <p>
          <ButtonLabel>ルームに参加</ButtonLabel>
          を押して、ホストから教えてもらったルーム ID
          を入力するか、教えてもらった URL から直接ルームに参加しよう。
        </p>
      </>
    ),
  },
  {
    name: "キホンのあそびカタ！ 1",
    eyebrow: "キホンのあそびカタ！ 1",
    title: "お題",
    content: (
      <>
        <p>
          お題の出し方は、ホストが「{none}」「{random}」「{host}」から選べる。
        </p>
        <HowToImage src={promptIntroImage} width={1200} height={1200} />
      </>
    ),
  },
  {
    name: "キホンのあそびカタ！ 2",
    eyebrow: "キホンのあそびカタ！ 2",
    title: "写真を選ぶ",
    content: (
      <>
        <p>
          写真を 1
          枚選んで、写真について思いついたことをなんでもコメントしてみよう
        </p>
        <HowToImage src={selectImage} width={480} height={476} />
      </>
    ),
  },
  {
    name: "キホンのあそびカタ！ 3",
    eyebrow: "キホンのあそびカタ！ 3",
    title: "コメントする",
    content: (
      <>
        <p>
          ほかのだれかの写真を 1
          枚ずつ見て、思いついたことを、なんでもコメントしてみよう。
          <br />
          気になったところを押して虫眼鏡をかざすことで、そこについてコメントすることもできるよ
        </p>
        <HowToImage src={commentImage} width={480} height={391} />
      </>
    ),
  },
  {
    name: "キホンのあそびカタ！ 4",
    eyebrow: "キホンのあそびカタ！ 4",
    title: "共有",
    content: (
      <>
        <p>
          みんなのコメントを 1 つずつ見よう。
          <br />
          どう思ったか話し合ってみたり、気持ちをリアクションで表現してみてね。
        </p>
        <HowToImage src={reactionImage} width={480} height={474} />
      </>
    ),
  },
  {
    name: "キホンのあそびカタ！ 5",
    eyebrow: "キホンのあそびカタ！ 5",
    title: "ふりかえり",
    content: (
      <>
        <p>
          みんなのミカタをふりかえろう。
          <br />
          ふりかえりが終わったら、ホストが
          <ButtonLabel>もう一度</ButtonLabel>か
          <ButtonLabel ghost>ルームに戻る</ButtonLabel>
          が選べるよ
        </p>
        <HowToImage src={postImage} width={480} height={505} />
      </>
    ),
  },
  {
    name: "モードの説明",
    title: "モードの説明",
    content: (
      <ul className="howto-modes">
        {MODES.map((m) => (
          <li key={m}>
            {/* 待機画面と同じモードの絵。名前の文字で分かるので読み上げない */}
            <img
              className="howto-mode-image"
              src={MODE_INFO[m].image}
              alt=""
              width={800}
              height={581}
              loading="lazy"
            />
            <strong>{MODE_INFO[m].label}</strong>
            <p>{MODE_HOWTO[m]}</p>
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
