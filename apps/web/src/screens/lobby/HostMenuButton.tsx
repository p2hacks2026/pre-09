import type { Player, PlayerId } from "@repo/shared";
import { Crown, Ellipsis, UserX } from "lucide-react";
import { useState } from "react";
import { Modal } from "../../layout/Modal";

type HostMenuButtonProps = {
  player: Player;
  /** Discord の部屋か（キックした人がもう一度入る方法の説明が変わる） */
  discordRoom: boolean;
  onTransferHost: (playerId: PlayerId) => void;
  onKick: (playerId: PlayerId) => void;
};

/** ポップアップの中身: 操作を選ぶ → 確かめる */
type MenuStep = "menu" | "transfer" | "kick";

/**
 * ホストの画面で、ほかの人の行の右端に置く「…」ボタン。
 * 押すとポップアップで「ホストを譲渡」「部屋からキック」を選び、確かめてから行う
 */
export function HostMenuButton({
  player,
  discordRoom,
  onTransferHost,
  onKick,
}: HostMenuButtonProps) {
  const [step, setStep] = useState<MenuStep | null>(null);
  const close = () => setStep(null);
  const who = `${player.name}さん`;

  return (
    <>
      <button
        type="button"
        className="member-action"
        aria-label={`${who}の操作`}
        aria-haspopup="dialog"
        onClick={() => setStep("menu")}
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
        {step === "transfer" && (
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
              {discordRoom
                ? "アクティビティを開き直せば、もう一度入れます。"
                : "ルーム ID を入れれば、もう一度入れます。"}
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
