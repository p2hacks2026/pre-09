import { type Phase, PhaseSchema } from "@repo/shared";

/** 画面に出すフェーズの名前 */
export const PHASE_LABELS: Record<Phase, string> = {
  lobby: "待機",
  posting: "投稿",
  commenting: "コメント",
  reveal: "結果発表",
  result: "ふりかえり",
};

export const PHASES = PhaseSchema.options;
