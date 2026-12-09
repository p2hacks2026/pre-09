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
  /** 横の位置（%） */
  x: number;
  /** 上がるあいだに横へずれる量（px） */
  drift: number;
};

/** 浮かんでいるマークを持つ。add で足し（多すぎたら足さない）、浮かび終わったら remove で消す */
export function useFloatingReactions() {
  const [items, setItems] = useState<Floating[]>([]);
  const nextId = useRef(0);
  const add = useCallback((kind: ReactionKind) => {
    setItems((list) =>
      list.length >= REACTION_MAX_FLOATING
        ? list
        : [
            ...list,
            {
              id: nextId.current++,
              kind,
              x: 55 + Math.random() * 35,
              drift: (Math.random() - 0.5) * 60,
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
          className="floating-reaction"
          src={IMAGES[f.kind]}
          alt=""
          draggable={false}
          style={
            { "--x": `${f.x}%`, "--drift": `${f.drift}px` } as CSSProperties
          }
          onAnimationEnd={() => onDone(f.id)}
        />
      ))}
    </div>
  );
}

type BarProps = {
  onReact: (kind: ReactionKind) => void;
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
          onClick={() => onReact(kind)}
        >
          <img src={image} alt="" draggable={false} />
        </button>
      ))}
    </fieldset>
  );
}
