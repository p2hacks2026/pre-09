import { z } from "zod";

// 仮のスキーマ。フロントとサーバーの両方から import できるかを確かめるために置いている。
// フェーズ名は CLAUDE.md の「必ず作る機能（MVP）」に合わせている。
export const PhaseSchema = z.enum([
  "lobby",
  "posting",
  "commenting",
  "reveal",
  "result",
]);

export type Phase = z.infer<typeof PhaseSchema>;
