import {
  NO_PROMPT_TEXT,
  PROMPT_INTRO_MS,
  PROMPT_INTRO_TIMELINE,
  type RoomState,
  showsPromptIntro,
} from "@repo/shared";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import illustration from "../assets/prompt-intro.webp";
import "./PromptIntro.css";

// 投稿が始まったときにすぐ出せるよう、アプリを開いたときに絵を読み込んでおく
new Image().src = illustration;

/** 演出の各段階が始まる時刻（演出を出してからのミリ秒）を、CSS の変数にする */
const TIMELINE_STYLE = (() => {
  const t = PROMPT_INTRO_TIMELINE;
  const illustrationAt = t.blank;
  const promptAt = illustrationAt + t.illustrationIn + t.beforePrompt;
  const fadeOutAt = promptAt + t.promptIn + t.hold;
  return {
    "--intro-illustration-at": `${illustrationAt}ms`,
    "--intro-illustration-in": `${t.illustrationIn}ms`,
    "--intro-prompt-at": `${promptAt}ms`,
    "--intro-prompt-in": `${t.promptIn}ms`,
    "--intro-fade-out-at": `${fadeOutAt}ms`,
    "--intro-fade-out": `${t.fadeOut}ms`,
  } as CSSProperties;
})();

/** お題の字の大きさの下限（px） */
const MIN_FONT_PX = 10;

/** 短いお題の字が大きくなりすぎないよう、1 行にこの文字数は入る大きさまでにする */
const MIN_CHARS_PER_LINE = 5;

/**
 * 投稿（posting）が始まったときに、お題の演出を出すか決める（#151）。
 * この画面がつながったまま、投稿が始まったのを受け取ったときだけ出す。
 * 読み込み直したとき（最初に受け取った状態が投稿）と、投稿のあいだにつなぎ直したときは出さない。
 * 待機の「はじめる」ではいつも出し（お題なしなら「なんでも」と出す）、「もう一度」ではお題が変わったときだけ出す
 * （packages/shared の showsPromptIntro）
 */
export function usePromptIntro(roomState: RoomState | null) {
  const previous = useRef<RoomState | null>(null);
  const [intro, setIntro] = useState<{ step: number; prompt: string } | null>(
    null,
  );
  // 投稿画面が一瞬見えてから演出が出ることのないよう、画面を描く前に決める
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = roomState;
    if (!before || !roomState || roomState.watching) return;
    const prompt = roomState.prompt;
    if (
      roomState.phase === "posting" &&
      (before.phase === "lobby" || before.phase === "result") &&
      showsPromptIntro(before.phase, before.prompt, prompt)
    ) {
      setIntro({ step: roomState.step, prompt: prompt ?? NO_PROMPT_TEXT });
    }
  }, [roomState]);
  const end = useCallback(() => setIntro(null), []);
  // 投稿のあいだだけ出す（演出の途中でフェーズが進んだら、そこで消す）
  const current =
    intro && roomState?.phase === "posting" && roomState.step === intro.step
      ? intro
      : null;
  return { intro: current, end };
}

type Props = {
  prompt: string;
  /** 演出が終わったとき */
  onEnd: () => void;
};

/**
 * 投稿が始まったときに、お題を大きく出す演出（#151）。画面全体を覆う。
 * 何もない画面 → 吹き出しの看板を持った鳥の絵を、大きいところから縮めながら出す → 吹き出しの中にお題を出す →
 * 絵を消す（同時に、下の投稿画面が見えてくる）の順に進む。時間は packages/shared の PROMPT_INTRO_TIMELINE
 */
export function PromptIntro({ prompt, onEnd }: Props) {
  useEffect(() => {
    const id = window.setTimeout(onEnd, PROMPT_INTRO_MS);
    return () => window.clearTimeout(id);
  }, [onEnd]);
  const { boxRef, textRef } = useFitText(prompt);

  return (
    <div className="prompt-intro" style={TIMELINE_STYLE} role="status">
      <div className="prompt-intro-stage">
        <img
          className="prompt-intro-illustration"
          src={illustration}
          alt=""
          width={1200}
          height={1200}
        />
        <div className="prompt-intro-bubble" ref={boxRef}>
          <p className="prompt-intro-text" ref={textRef}>
            <span className="prompt-intro-label">お題</span>
            <span className="prompt-intro-prompt">{prompt}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * お題の字を、吹き出しの中の枠に収まるいちばん大きい大きさにする。
 * 絵の大きさ（画面の大きさ）とお題の長さで変わるので、実際に置いて確かめる。
 * 画面の大きさが変わったときと、フォントを読み込んだとき（字の幅が変わる）にも合わせ直す
 */
function useFitText(text: string) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 文が変わったら、置いた文の大きさを測り直す
  useLayoutEffect(() => {
    const box = boxRef.current;
    const p = textRef.current;
    if (!box || !p) return;
    const fits = () =>
      p.scrollHeight <= box.clientHeight && p.scrollWidth <= box.clientWidth;
    const fit = () => {
      let low = MIN_FONT_PX;
      let high = Math.max(low, box.clientWidth / MIN_CHARS_PER_LINE);
      // 収まる大きさ（low）と収まらない大きさ（high）のあいだを、半分ずつ狭める
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        p.style.fontSize = `${mid}px`;
        if (fits()) low = mid;
        else high = mid;
      }
      p.style.fontSize = `${low}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [text]);
  return { boxRef, textRef };
}
