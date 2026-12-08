import { Lock } from "lucide-react";
import { Screen } from "../layout/Screen";

type Props = {
  onNext: () => void;
};

/**
 * ひっくり返し（reveal）。中身は #41 で作る。いまは画面の枠だけ。
 * 演出では光の点滅・強い画面の反転・急な場面転換を使わない（CLAUDE.md の判断の基準）
 */
export function Reveal({ onNext }: Props) {
  return (
    <Screen
      actions={
        <button type="button" className="btn" onClick={onNext}>
          コメントを開く
        </button>
      }
    >
      <h1>みんなの視点をひらこう</h1>
      <div className="photo-placeholder large">写真</div>
      <p className="placeholder with-icon">
        <Lock size={16} aria-hidden="true" />
        みんなのコメントはまだ閉じています
      </p>
    </Screen>
  );
}
