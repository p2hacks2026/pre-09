import {
  type Mode,
  REACTION_MAX_FLOATING,
  type ReactionKind,
} from "@repo/shared";
import { type CSSProperties, useCallback, useRef, useState } from "react";
import flame from "../assets/reactions/flame.webp";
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

/**
 * そのモードで出すリアクション。カジュアルだけ、「びっくり」を炎の絵にする（送るときの種類は surprise のまま。
 * 同じ部屋の人はみんな同じモードなので、受け取った画面でも炎で浮かぶ）
 */
export function reactionsFor(mode: Mode | undefined): typeof REACTIONS {
  if (mode !== "casual") return REACTIONS;
  return REACTIONS.map((r) =>
    r.kind === "surprise" ? { ...r, label: "ほのお", image: flame } : r,
  );
}

const imageOf = (mode: Mode | undefined, kind: ReactionKind): string =>
  reactionsFor(mode).find((r) => r.kind === kind)?.image ?? "";

/** 浮かんでいるマーク 1 つ */
type Floating = {
  id: number;
  kind: ReactionKind;
  /** 横の位置（CSS の left。重ねる層の左端から） */
  x: string;
  /** 上がるあいだに横へずれる量（px） */
  drift: number;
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

/** 浮かんでいるマークを持つ。add で足し（多すぎたら足さない）、浮かび終わったら remove で消す */
export function useFloatingReactions() {
  const [items, setItems] = useState<Floating[]>([]);
  const nextId = useRef(0);
  const add = useCallback((kind: ReactionKind) => {
    // 画面の欄の位置を読むので、state を変える関数の外で決める
    const x = pickX();
    const drift = (Math.random() * 2 - 1) * MAX_DRIFT;
    setItems((list) =>
      list.length >= REACTION_MAX_FLOATING
        ? list
        : [
            ...list,
            {
              id: nextId.current++,
              kind,
              x,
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
  /** 部屋のモード（カジュアルでは、「びっくり」を炎の絵で浮かべる） */
  mode: Mode | undefined;
  onDone: (id: number) => void;
};

/** 画面の上に重ねて、マークを浮かべる。押したり読んだりの邪魔をしないよう、操作は下に通す */
export function ReactionLayer({ items, mode, onDone }: LayerProps) {
  return (
    <div className="reaction-layer" aria-hidden="true">
      {items.map((f) => (
        <img
          key={f.id}
          className="floating-reaction"
          src={imageOf(mode, f.kind)}
          alt=""
          draggable={false}
          style={{ "--x": f.x, "--drift": `${f.drift}px` } as CSSProperties}
          onAnimationEnd={() => onDone(f.id)}
        />
      ))}
    </div>
  );
}

/**
 * 押したボタンを弾ませる。スマホでは押しているあいだ指で隠れるので、離したあとも見えるように、大きくしてから戻す。
 * 続けて押したときはやり直す。動きを減らす設定のときは弾ませない
 */
function pop(button: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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

type BarProps = {
  /** 部屋のモード（カジュアルでは、「びっくり」を炎の絵にする） */
  mode: Mode;
  onReact: (kind: ReactionKind) => void;
  disabled?: boolean;
};

/** リアクションの 4 つのボタン */
export function ReactionBar({ mode, onReact, disabled }: BarProps) {
  return (
    // つながっていないあいだは、fieldset ごと押せないようにする
    <fieldset
      className="reaction-bar"
      aria-label="リアクション"
      disabled={disabled}
    >
      {reactionsFor(mode).map(({ kind, label, image }) => (
        <button
          key={kind}
          type="button"
          className="reaction-button"
          aria-label={label}
          onClick={(e) => {
            pop(e.currentTarget);
            onReact(kind);
          }}
        >
          <img src={image} alt="" draggable={false} />
        </button>
      ))}
    </fieldset>
  );
}
