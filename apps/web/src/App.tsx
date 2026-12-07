import { type Phase, PhaseSchema } from "@repo/shared";

// 仮の画面。packages/shared を import できるかを確かめるためのもの。
// 画面の土台は Issue #22 で作る。
export function App() {
  const phase: Phase = PhaseSchema.parse("lobby");
  return <p>phase: {phase}</p>;
}
