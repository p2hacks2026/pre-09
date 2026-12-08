import { type Mode, ModeSchema } from "@repo/shared";

/** モードの並び（待機画面で左右の矢印を押したときの順） */
export const MODES = ModeSchema.options;

/** 待機画面で出すモードの名前と説明。名前は仮（CLAUDE.md の「ホスト・人数・名前・モード」） */
export const MODE_INFO: Record<Mode, { label: string; description: string }> = {
  casual: {
    label: "カジュアル",
    description: "友達どうしで、写真に新しい視点や面白いところを見つける。",
  },
  icebreak: {
    label: "アイスブレイク",
    description: "グループワークなどで、初対面の人どうしがお互いを知る。",
  },
  ideahack: {
    label: "アイデアハック",
    description: "自分には思いつかないアイデアを知る。",
  },
};

/** となりのモード。delta が 1 なら次、-1 なら前。端まで行ったら反対の端に戻る */
export function shiftMode(mode: Mode, delta: number): Mode {
  const i = MODES.indexOf(mode);
  return MODES[(i + delta + MODES.length) % MODES.length] ?? mode;
}
