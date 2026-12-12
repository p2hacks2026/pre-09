import { REACTION_MAX_FLOATING, type ReactionKind } from "@repo/shared";
import { type CSSProperties, useCallback, useRef, useState } from "react";
import heart from "../assets/reactions/heart.webp";
import question from "../assets/reactions/question.webp";
import sparkle from "../assets/reactions/sparkle.webp";
import surprise from "../assets/reactions/surprise.webp";
import "./reaction.css";

// リアクション（CLAUDE.md の「判断の基準」）。ひっくり返しのあいだ、押したマークが全員の画面に浮かんで消える。
// 押した人の名前も数も出さず、保存もしない。点滅はさせず、下から上へゆっくり浮かんで薄くなる

/**
 * 4 種類のリアクションの名前とイラスト。並びはボタンの順。
 * イラストはチームで描いたもの（apps/web/CLAUDE.md の「アイコン」の例外）
 */
export const REACTIONS: readonly {
  kind: ReactionKind;
  label: string;
  image: string;
}[] = [
  { kind: "heart", label: "ハート", image: heart },
  { kind: "sparkle", label: "きらきら", image: sparkle },
  { kind: "surprise", label: "びっくり", image: surprise },
  { kind: "question", label: "はてな", image: question },
];

const IMAGES = Object.fromEntries(
  REACTIONS.map((r) => [r.kind, r.image]),
) as Record<ReactionKind, string>;

/** 浮かんでいるマーク 1 つ */
type Floating = {
  id: number;
  kind: ReactionKind;
  /** 横の位置（CSS の left。重ねる層の左端から） */
  x: string;
  /** 上がるあいだに横へずれる量（px） */
  drift: number;
  /** 自分が押したマークなら、浮かび始める高さ（CSS の bottom。重ねる層の下の端から）。ほかの人のマークは null */
  bottom: string | null;
};

/** 上がるあいだに横へずれる量の最大（px。片側） */
const MAX_DRIFT = 30;

/** 欄の端からマークの中心までの最小の距離（px）。マークの幅 44px の半分と、横へずれる量 */
const EDGE = 22 + MAX_DRIFT;

/**
 * マークを浮かべる横の位置を決める。ひっくり返しの本人のコメントとみんなのコメントの欄（.reveal-side）の
 * 左端から右端のあいだにし、横へずれてもマークが欄からはみ出さないようにする。
 * 欄が見つからないときは、これまでどおり列の右寄りにする
 */
function pickX(): string {
  const layer = document
    .querySelector(".reaction-layer")
    ?.getBoundingClientRect();
  const side = document.querySelector(".reveal-side")?.getBoundingClientRect();
  if (!layer || !side || side.width <= EDGE * 2) {
    return `${55 + Math.random() * 35}%`;
  }
  const left = side.left - layer.left + EDGE;
  return `${left + Math.random() * (side.width - EDGE * 2)}px`;
}

/** 自分が押したマークの、浮かび始める場所。押したボタンにちょうど重ね、自分が押したから出たと分かるようにする */
function startFrom(button: HTMLElement): Pick<Floating, "x" | "bottom"> | null {
  const layer = document
    .querySelector(".reaction-layer")
    ?.getBoundingClientRect();
  if (!layer) return null;
  const rect = button.getBoundingClientRect();
  return {
    x: `${rect.left + rect.width / 2 - layer.left}px`,
    bottom: `${layer.bottom - rect.bottom}px`,
  };
}

/**
 * 浮かんでいるマークを持つ。add で足し（多すぎたら足さない）、浮かび終わったら remove で消す。
 * 自分が押したときは、add に押したボタン（from）を渡すと、そのボタンから飛び出す
 */
export function useFloatingReactions() {
  const [items, setItems] = useState<Floating[]>([]);
  const nextId = useRef(0);
  const add = useCallback((kind: ReactionKind, from?: HTMLElement) => {
    // 画面の欄の位置を読むので、state を変える関数の外で決める
    const start = (from && startFrom(from)) ?? { x: pickX(), bottom: null };
    const drift = (Math.random() * 2 - 1) * MAX_DRIFT;
    setItems((list) =>
      list.length >= REACTION_MAX_FLOATING
        ? list
        : [
            ...list,
            {
              id: nextId.current++,
              kind,
              ...start,
              drift,
            },
          ],
    );
  }, []);
  const remove = useCallback((id: number) => {
    setItems((list) => list.filter((f) => f.id !== id));
  }, []);
  return { items, add, remove };
}

type LayerProps = {
  items: Floating[];
  onDone: (id: number) => void;
};

/** 画面の上に重ねて、マークを浮かべる。押したり読んだりの邪魔をしないよう、操作は下に通す */
export function ReactionLayer({ items, onDone }: LayerProps) {
  return (
    <div className="reaction-layer" aria-hidden="true">
      {items.map((f) => (
        <img
          key={f.id}
          className={
            f.bottom === null ? "floating-reaction" : "floating-reaction mine"
          }
          src={IMAGES[f.kind]}
          alt=""
          draggable={false}
          style={
            {
              "--x": f.x,
              "--drift": `${f.drift}px`,
              ...(f.bottom !== null && { "--bottom": f.bottom }),
            } as CSSProperties
          }
          onAnimationEnd={() => onDone(f.id)}
        />
      ))}
    </div>
  );
}

/** 押したあとの、ボタンのまわりに広がる輪の時間（ms） */
const RING_MS = 500;

/**
 * 押したボタンを、指を離したあとも見えるように弾ませ、まわりにうすい輪を 1 回広げる。
 * 続けて押したときは、弾みだけをやり直す。輪は、広がり終わるまで次を出さない（連打で点滅して見えないように）。
 * 動きを減らす設定のときは弾ませず、輪も広げずにその場でふわっと出して消す
 */
function pop(button: HTMLElement) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced) {
    button.animate(
      [
        { transform: "scale(0.92)" },
        { transform: "scale(1.2)", offset: 0.35 },
        { transform: "scale(0.97)", offset: 0.7 },
        { transform: "scale(1)" },
      ],
      { duration: 350, easing: "ease-out" },
    );
  }
  const ring = button.querySelector(".reaction-ring");
  if (!ring || ring.getAnimations().length > 0) return;
  ring.animate(
    reduced
      ? [{ opacity: 0 }, { opacity: 0.5, offset: 0.3 }, { opacity: 0 }]
      : [
          { opacity: 0.5, transform: "scale(1)" },
          { opacity: 0, transform: "scale(1.6)" },
        ],
    { duration: RING_MS, easing: "ease-out" },
  );
}

type BarProps = {
  /** button は押したボタン。自分のマークを、そこから飛び出させるために渡す */
  onReact: (kind: ReactionKind, button: HTMLElement) => void;
  disabled?: boolean;
};

/** リアクションの 4 つのボタン */
export function ReactionBar({ onReact, disabled }: BarProps) {
  return (
    // つながっていないあいだは、fieldset ごと押せないようにする
    <fieldset
      className="reaction-bar"
      aria-label="リアクション"
      disabled={disabled}
    >
      {REACTIONS.map(({ kind, label, image }) => (
        <button
          key={kind}
          type="button"
          className="reaction-button"
          aria-label={label}
          onClick={(e) => {
            pop(e.currentTarget);
            onReact(kind, e.currentTarget);
          }}
        >
          <span className="reaction-ring" aria-hidden="true" />
          <img src={image} alt="" draggable={false} />
        </button>
      ))}
    </fieldset>
  );
}
