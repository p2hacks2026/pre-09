import { type Phase, PhaseSchema } from "@repo/shared";

/** 画面に出すフェーズの名前 */
export const PHASE_LABELS: Record<Phase, string> = {
  lobby: "待機",
  posting: "投稿",
  commenting: "コメント",
  reveal: "ひっくり返し",
  result: "結果",
};

export const PHASES = PhaseSchema.options;

/** 次のフェーズ。result の次はない（result のまま） */
export function nextPhase(phase: Phase): Phase {
  const i = PHASES.indexOf(phase);
  return PHASES[Math.min(i + 1, PHASES.length - 1)] ?? phase;
}
