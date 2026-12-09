import { REACTION_MAX_FLOATING, type ReactionKind } from "@repo/shared";
import {
  CircleAlert,
  CircleQuestionMark,
  Heart,
  type LucideIcon,
  Sparkles,
} from "lucide-react";
import { type CSSProperties, useCallback, useRef, useState } from "react";
import "./reaction.css";

// リアクション（CLAUDE.md の「判断の基準」）。ひっくり返しのあいだ、押したマークが全員の画面に浮かんで消える。
// 押した人の名前も数も出さず、保存もしない。点滅はさせず、下から上へゆっくり浮かんで薄くなる

/** 4 種類のリアクションの名前とアイコン。並びはボタンの順 */
export const REACTIONS: readonly {
  kind: ReactionKind;
  label: string;
  Icon: LucideIcon;
}[] = [
  { kind: "heart", label: "ハート", Icon: Heart },
  { kind: "sparkle", label: "きらきら", Icon: Sparkles },
  { kind: "surprise", label: "びっくり", Icon: CircleAlert },
  { kind: "question", label: "はてな", Icon: CircleQuestionMark },
];

const ICONS = Object.fromEntries(
  REACTIONS.map((r) => [r.kind, r.Icon]),
) as Record<ReactionKind, LucideIcon>;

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
      {items.map((f) => {
        const Icon = ICONS[f.kind];
        return (
          <span
            key={f.id}
            className={`floating-reaction ${f.kind}`}
            style={
              { "--x": `${f.x}%`, "--drift": `${f.drift}px` } as CSSProperties
            }
            onAnimationEnd={() => onDone(f.id)}
          >
            <Icon size={34} fill="currentColor" fillOpacity={0.25} />
          </span>
        );
      })}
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
      {REACTIONS.map(({ kind, label, Icon }) => (
        <button
          key={kind}
          type="button"
          className={`reaction-button ${kind}`}
          aria-label={label}
          onClick={() => onReact(kind)}
        >
          <Icon size={22} aria-hidden="true" />
        </button>
      ))}
    </fieldset>
  );
}
