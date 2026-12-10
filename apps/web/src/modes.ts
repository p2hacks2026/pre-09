import { type Mode, ModeSchema, type PromptStyle } from "@repo/shared";

/** モードの並び（待機画面で左右の矢印を押したときの順） */
export const MODES = ModeSchema.options;

type ModeInfo = {
  /** 待機画面で出すモードの名前。仮 */
  label: string;
  /** 待機画面で出すモードの説明 */
  description: string;
  /** コメント画面の問いかけの文。撮影のお題の候補は、サーバーも使うので packages/shared の MODE_PROMPTS にある */
  commentQuestion: string;
};

/** モードごとの名前・説明・問いかけ（CLAUDE.md の「ホスト・人数・名前・モード」） */
export const MODE_INFO: Record<Mode, ModeInfo> = {
  casual: {
    label: "カジュアル",
    description:
      "みんなでわいわい、写真に新しい視点や面白いところを見つけよう！",
    commentQuestion: "この写真の、どこが気になった？",
  },
  icebreak: {
    label: "アイスブレイク",
    description: "グループワークの前にお互いを知ろう",
    // 投稿者は reveal まで隠すので、撮った人を想像してもらう
    commentQuestion: "この写真から、撮った人はどんな人だと思う？",
  },
  ideahack: {
    label: "アイデアハック",
    description: "新しい視点、アイデアを得る",
    commentQuestion: "この写真から、どんなアイデアが浮かぶ？",
  },
};

/** となりのモード。delta が 1 なら次、-1 なら前。端まで行ったら反対の端に戻る */
export function shiftMode(mode: Mode, delta: number): Mode {
  const i = MODES.indexOf(mode);
  return MODES[(i + delta + MODES.length) % MODES.length] ?? mode;
}

/** お題の出し方の名前（待機画面の切り替えに出す。CLAUDE.md の「お題の出し方」） */
export const PROMPT_STYLE_LABEL: Record<PromptStyle, string> = {
  none: "なし",
  random: "ランダム",
  host: "ホストが決める",
};
