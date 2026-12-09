import { type Mode, ModeSchema } from "@repo/shared";

/** モードの並び（待機画面で左右の矢印を押したときの順） */
export const MODES = ModeSchema.options;

type ModeInfo = {
  /** 待機画面で出すモードの名前。仮 */
  label: string;
  /** 待機画面で出すモードの説明 */
  description: string;
  /** 投稿画面で出す撮影のお題の候補。仮の文（#57）。どれを出すかは #77 で決める */
  prompts: readonly string[];
  /** コメント画面の問いかけの文。仮の文（#57） */
  commentQuestion: string;
};

/** モードごとの名前・説明・お題の候補・問いかけ（CLAUDE.md の「ホスト・人数・名前・モード」） */
export const MODE_INFO: Record<Mode, ModeInfo> = {
  casual: {
    label: "カジュアル",
    description: "友達どうしで、写真に新しい視点や面白いところを見つける。",
    prompts: [
      "思わず二度見したもの",
      "最近いちばん気になった色",
      "ちょっと不思議な形",
      "誰かに見せたくなった景色",
      "身の回りの小さな発見",
    ],
    commentQuestion: "この写真の、どこが気になった？",
  },
  icebreak: {
    label: "アイスブレイク",
    description: "グループワークなどで、初対面の人どうしがお互いを知る。",
    prompts: [
      "最近のお気に入り",
      "毎日使っているもの",
      "自分らしいと思うもの",
      "最近ちょっとうれしかったこと",
      "好きな場所",
    ],
    // 投稿者は reveal まで隠すので、撮った人を想像してもらう
    commentQuestion: "この写真から、撮った人はどんな人だと思う？",
  },
  ideahack: {
    label: "アイデアハック",
    description: "自分には思いつかないアイデアを知る。",
    prompts: [
      "もっと便利にできそうなもの",
      "使いにくいと感じるもの",
      "別の使い方ができそうなもの",
      "組み合わせると面白そうなもの",
      "困っている人がいそうな場面",
    ],
    commentQuestion: "この写真から、どんなアイデアが浮かぶ？",
  },
};

/** となりのモード。delta が 1 なら次、-1 なら前。端まで行ったら反対の端に戻る */
export function shiftMode(mode: Mode, delta: number): Mode {
  const i = MODES.indexOf(mode);
  return MODES[(i + delta + MODES.length) % MODES.length] ?? mode;
}
