import {
  PHASE_INTRO_MS,
  PHASE_INTRO_TIMELINE,
  type Phase,
  type RoomState,
} from "@repo/shared";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import before from "../assets/phase-intro-1.webp";
import after from "../assets/phase-intro-2.webp";
import "./PhaseIntro.css";

// 切り替わったときにすぐ出せるよう、アプリを開いたときに絵を読み込んでおく
for (const src of [before, after]) new Image().src = src;

/** 演出の各段階が始まる時刻（演出を出してからのミリ秒）を、CSS の変数にする */
const TIMELINE_STYLE = (() => {
  const t = PHASE_INTRO_TIMELINE;
  const textAt = t.illustrationIn;
  const switchAt = textAt + t.textIn + t.beforeSwitch;
  const outAt = switchAt + t.afterSwitch;
  return {
    "--phase-intro-in": `${t.illustrationIn}ms`,
    "--phase-intro-text-at": `${textAt}ms`,
    "--phase-intro-text-in": `${t.textIn}ms`,
    "--phase-intro-switch-at": `${switchAt}ms`,
    "--phase-intro-out-at": `${outAt}ms`,
    "--phase-intro-out": `${t.fadeOut}ms`,
  } as CSSProperties;
})();

/** 演出を出すフェーズと、吹き出しに出す言葉 */
const INTRO_TEXT: Partial<Record<Phase, string>> = {
  commenting: "コメントしよう！",
  reveal: "シェアしよう！",
};

/**
 * コメント（commenting）か共有（reveal）に進んだときに、演出を出すか決める。
 * お題の演出（PromptIntro.tsx）と同じく、この画面がつながったまま、フェーズが進んだのを受け取ったときだけ出す
 * （読み込み直したときや、観戦している人には出さない）。
 * コメントする写真が誰にもないと、投稿からそのまま共有に進むので、投稿からの共有でも出す
 */
export function usePhaseIntro(roomState: RoomState | null) {
  const previous = useRef<RoomState | null>(null);
  const [intro, setIntro] = useState<{ step: number; text: string } | null>(
    null,
  );
  // 次の画面が一瞬見えてから演出が出ることのないよう、画面を描く前に決める
  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = roomState;
    if (!last || !roomState || roomState.watching) return;
    if (last.phase === roomState.phase) return;
    if (last.phase !== "posting" && last.phase !== "commenting") return;
    const text = INTRO_TEXT[roomState.phase];
    if (text) setIntro({ step: roomState.step, text });
  }, [roomState]);
  const end = useCallback(() => setIntro(null), []);
  // 演出の途中で部屋が先に進んだら、そこで消す
  const current =
    intro && roomState?.step === intro.step && INTRO_TEXT[roomState.phase]
      ? intro
      : null;
  return { intro: current, end };
}

type Props = {
  text: string;
  /** 演出が終わったとき */
  onEnd: () => void;
};

/**
 * コメント・共有に進んだときの演出。画面全体を覆う。
 * 1 枚目の絵を少し下から出す → 吹き出しに言葉を出す → 2 枚目の絵に切り替える →
 * 絵と言葉を一緒に、少し下に消す（同時に、下の次の画面が見えてくる）の順に進む。時間は packages/shared の PHASE_INTRO_TIMELINE
 */
export function PhaseIntro({ text, onEnd }: Props) {
  useEffect(() => {
    const id = window.setTimeout(onEnd, PHASE_INTRO_MS);
    return () => window.clearTimeout(id);
  }, [onEnd]);

  return (
    <div className="phase-intro" style={TIMELINE_STYLE} role="status">
      <div className="phase-intro-stage">
        <img
          className="phase-intro-before"
          src={before}
          alt=""
          width={1200}
          height={900}
        />
        <img
          className="phase-intro-after"
          src={after}
          alt=""
          width={1200}
          height={900}
        />
        <p className="phase-intro-text">{text}</p>
      </div>
    </div>
  );
}
