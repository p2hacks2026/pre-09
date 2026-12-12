import type { Phase, Player, PlayerId } from "@repo/shared";
import { Crown, Ellipsis, UserX } from "lucide-react";
import { useState } from "react";
import { Modal } from "../../layout/Modal";

type HostMenuButtonProps = {
  player: Player;
  /** Discord の部屋か（キックした人がもう一度入る方法の説明が変わる） */
  discordRoom: boolean;
  /**
   * 待機画面では渡す。ゲームの途中（ヘッダーの参加者の一覧）では渡さず、キックだけを出す
   * （ホストの譲渡は、待機画面でだけできる）
   */
  onTransferHost?: (playerId: PlayerId) => void;
  onKick: (playerId: PlayerId) => void;
  /** いまのフェーズ。ゲームの途中では、キックしたときにどうなるかの説明が変わる */
  phase: Phase;
  /** 部屋の参加者の数（キックする人も入れる） */
  playerCount: number;
};

/** ポップアップの中身: 操作を選ぶ → 確かめる */
type MenuStep = "menu" | "transfer" | "kick";

/**
 * ホストの画面で、ほかの人の行の右端に置く「…」ボタン。
 * 押すとポップアップで「ホストを譲渡」「部屋からキック」を選び、確かめてから行う。
 * ゲームの途中は、キックだけなので、すぐにキックの確認を出す
 */
export function HostMenuButton({
  player,
  discordRoom,
  onTransferHost,
  onKick,
  phase,
  playerCount,
}: HostMenuButtonProps) {
  const [step, setStep] = useState<MenuStep | null>(null);
  const close = () => setStep(null);
  const who = `${player.name}さん`;
  const firstStep: MenuStep = onTransferHost ? "menu" : "kick";
  // 確認の「もどる」: 操作を選ぶところがあれば、そこに戻る。なければ閉じる
  const back = () => (firstStep === "menu" ? setStep("menu") : close());

  return (
    <>
      <button
        type="button"
        className="member-action"
        aria-label={`${who}の操作`}
        aria-haspopup="dialog"
        onClick={() => setStep(firstStep)}
      >
        <Ellipsis size={18} aria-hidden="true" />
      </button>
      <Modal open={step !== null} onClose={close} title={who}>
        {step === "menu" && (
          <div className="menu-actions">
            <button
              type="button"
              className="btn ghost"
              onClick={() => setStep("transfer")}
            >
              <Crown size={18} aria-hidden="true" />
              ホストを譲渡
            </button>
            <button
              type="button"
              className="btn ghost danger"
              onClick={() => setStep("kick")}
            >
              <UserX size={18} aria-hidden="true" />
              部屋からキック
            </button>
          </div>
        )}
        {step === "transfer" && onTransferHost && (
          <>
            <p className="confirm-text">
              {who}
              をホストにしますか？あなたはホストではなくなり、モードを選んだりゲームを始めたりできなくなります。
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setStep("menu")}
              >
                もどる
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  close();
                  onTransferHost(player.id);
                }}
              >
                譲渡する
              </button>
            </div>
          </>
        )}
        {step === "kick" && (
          <>
            <p className="confirm-text">
              {who}を部屋から外しますか？
              {kickNote({ who, phase, playerCount, discordRoom })}
            </p>
            <div className="confirm-actions">
              <button type="button" className="btn ghost" onClick={back}>
                {firstStep === "menu" ? "もどる" : "キャンセル"}
              </button>
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  close();
                  onKick(player.id);
                }}
              >
                キックする
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

/**
 * キックの確認に添える説明。待機中は、もう一度入れること。
 * ゲームの途中は「退出」と同じく、投稿・コメントのあいだなら写真とコメントが消えること、
 * 残りが 1 人になってゲームが終わること、ゲームが終わるまで入り直せないことを伝える（CLAUDE.md の「退出」）
 */
function kickNote({
  who,
  phase,
  playerCount,
  discordRoom,
}: {
  who: string;
  phase: Phase;
  playerCount: number;
  discordRoom: boolean;
}): string {
  if (phase === "lobby") {
    return discordRoom
      ? "アクティビティを開き直せば、もう一度入れます。"
      : "ルーム ID を入れれば、もう一度入れます。";
  }
  const erased =
    phase === "posting" || phase === "commenting"
      ? `${who}の写真と、${who}が書いたコメントは消えます。`
      : "";
  // ふりかえりでは、1 人になってもゲームを終えない（サーバーの endsAfterLeave と同じ）
  if (phase !== "result" && playerCount - 1 <= 1) {
    return `${erased}残りがあなた 1 人になるので、ゲームは終わります。`;
  }
  return (
    erased +
    (discordRoom
      ? "ゲームが終わるまでは、アクティビティを開き直すと観戦できます。"
      : "ゲームが終わって待機画面に戻るまで、入り直せません。")
  );
}
