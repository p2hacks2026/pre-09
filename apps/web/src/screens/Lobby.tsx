import {
  type Mode,
  type Player,
  type PlayerId,
  type PlayerName,
  PlayerNameSchema,
  ROOM_CAPACITY,
  type RoomState,
} from "@repo/shared";
import {
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Crown,
  Ellipsis,
  Pencil,
  Unplug,
  UserX,
} from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { NameField } from "../form/NameField";
import { Modal } from "../layout/Modal";
import { Screen } from "../layout/Screen";
import { MODE_INFO, shiftMode } from "../modes";
import { formatRoomId, type Room } from "../room";

type Props = {
  room: Room;
  /** サーバーから届いた部屋の状態。つながるまでは null */
  roomState: RoomState | null;
  /** いまサーバーとつながっているか */
  connected: boolean;
  onStart: () => void;
  /** 自分の名前を変える */
  onRename: (name: PlayerName) => void;
  /** ホストが、ほかの参加者にホストを譲る */
  onTransferHost: (playerId: PlayerId) => void;
  /** ホストが、ほかの参加者を部屋から外す */
  onKick: (playerId: PlayerId) => void;
  /** ホストが、モードを選ぶ */
  onSetMode: (mode: Mode) => void;
};

/** ホストを一番上にし、そのあとは入った順のまま並べる */
const hostFirst = (players: Player[]) =>
  [...players].sort((a, b) => Number(b.isHost) - Number(a.isHost));

/**
 * 待機（lobby）。PC・横向きのタブレットでは左右 6:4 に分け、左にルーム ID とモード、右に参加者を出す。
 * 縦向きのタブレットとスマホでは、ルーム ID → モード → 参加者の順に縦に並べる
 */
export function Lobby({
  room,
  roomState,
  connected,
  onStart,
  onRename,
  onTransferHost,
  onKick,
  onSetMode,
}: Props) {
  // モードはサーバーが持ち、ホストが切り替えると全員の画面がそろって変わる
  const mode = roomState?.mode ?? "casual";
  const info = MODE_INFO[mode];
  const members = hostFirst(roomState?.players ?? []);
  const isHost = members.some((m) => m.id === room.playerId && m.isHost);
  const slots = Array.from({ length: ROOM_CAPACITY }, (_, i) => members[i]);

  return (
    <Screen
      actionsAlign="center"
      actions={
        isHost ? (
          <button type="button" className="btn start-button" onClick={onStart}>
            はじめる
          </button>
        ) : (
          // ホストでない人の画面でも、同じ大きさにしてそろえる
          <button type="button" className="btn start-button" disabled>
            ホストが始めるのを待っています
          </button>
        )
      }
    >
      <div className="lobby">
        <section className="card lobby-room">
          <div className="hint">ルーム ID</div>
          {/* 口で伝えるためのもの。コピーボタンや共有ボタンは作らない（CLAUDE.md の判断の基準） */}
          <div className="room-code">{formatRoomId(room.roomId)}</div>
          <p className="hint">
            {isHost
              ? "このルーム ID を、一緒に遊ぶ人に口で伝えてください。"
              : "まだ来ていない人には、このルーム ID を口で伝えてください。"}
          </p>
        </section>

        <section className="card lobby-mode" aria-labelledby="mode-title">
          <h2 id="mode-title" className="card-title">
            モード{" "}
            {!isHost && <span className="count">（ホストが選びます）</span>}
          </h2>
          <div className="mode-switch">
            <button
              type="button"
              className="icon-button"
              aria-label="前のモード"
              disabled={!isHost}
              onClick={() => onSetMode(shiftMode(mode, -1))}
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <div className="mode-name" aria-live="polite">
              {info.label}
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="次のモード"
              disabled={!isHost}
              onClick={() => onSetMode(shiftMode(mode, 1))}
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
          {/* 説明の長さが変わっても、枠の高さは変えない */}
          <p className="mode-description">{info.description}</p>
        </section>

        <section className="card lobby-members" aria-labelledby="members-title">
          <h2 id="members-title" className="card-title">
            参加者{" "}
            <span className="count" aria-live="polite">
              {connected
                ? `${members.length} / ${ROOM_CAPACITY} 人`
                : "つないでいます…"}
            </span>
          </h2>
          {/* 最大の人数ぶんの枠を、いつも同じ大きさで出す。空いている枠は「待機中」 */}
          <ol className="members">
            {slots.map((m, i) =>
              m ? (
                // 人の出入りで並びが変わっても、開いているメニューが別の人のものにならないよう、参加者 ID を key にする
                <li
                  key={m.id}
                  className={m.id === room.playerId ? "member me" : "member"}
                >
                  <span className="avatar" aria-hidden="true">
                    {m.name.slice(0, 1)}
                  </span>
                  <span className="member-name">{m.name}</span>
                  {/* スマホの幅では、バッジはアイコンだけにする（文字は読み上げ用に残す） */}
                  {m.isHost && (
                    <span className="badge">
                      <Crown size={12} aria-hidden="true" />
                      <span className="badge-label">ホスト</span>
                    </span>
                  )}
                  {m.id === room.playerId && (
                    <span className="badge muted me-badge">あなた</span>
                  )}
                  {!m.connected && (
                    <span className="badge muted">
                      <Unplug size={12} aria-hidden="true" />
                      <span className="badge-label">切断中</span>
                    </span>
                  )}
                  {/* 操作のボタンは、名前のすぐ右ではなく枠の右端に置く */}
                  {m.id === room.playerId ? (
                    <RenameButton name={m.name} onRename={onRename} />
                  ) : (
                    isHost && (
                      <HostMenuButton
                        player={m}
                        onTransferHost={onTransferHost}
                        onKick={onKick}
                      />
                    )
                  )}
                </li>
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: 枠の位置そのものが key
                <li key={i} className="member empty">
                  {/* 参加済みの人の頭文字の丸と同じ大きさにする */}
                  <CircleUserRound
                    className="member-empty-icon"
                    aria-hidden="true"
                  />
                  待機中…
                </li>
              ),
            )}
          </ol>
        </section>
      </div>
    </Screen>
  );
}

type RenameButtonProps = {
  name: string;
  onRename: (name: PlayerName) => void;
};

/** 自分の行の右端に置く、名前を変えるボタン。押すとポップアップで新しい名前を入れてもらう */
function RenameButton({ name, onRename }: RenameButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="member-action"
        aria-label="名前を変更"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Pencil size={16} aria-hidden="true" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="名前を変更">
        {/* 閉じたら中身を消し、次に開いたときは今の名前から始める */}
        {open && (
          <RenameForm
            name={name}
            onSubmit={(newName) => {
              onRename(newName);
              setOpen(false);
            }}
          />
        )}
      </Modal>
    </>
  );
}

type RenameFormProps = {
  name: string;
  onSubmit: (name: PlayerName) => void;
};

function RenameForm({ name, onSubmit }: RenameFormProps) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = PlayerNameSchema.safeParse(value);
    if (!result.success) {
      setError("あなたの名前を入れてください。");
      inputRef.current?.focus();
      return;
    }
    onSubmit(result.data);
  };

  return (
    <form className="modal-form" onSubmit={submit}>
      <NameField
        inputRef={inputRef}
        value={value}
        onChange={(v) => {
          setError("");
          setValue(v);
        }}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn modal-submit">
        変更
      </button>
    </form>
  );
}

type HostMenuButtonProps = {
  player: Player;
  onTransferHost: (playerId: PlayerId) => void;
  onKick: (playerId: PlayerId) => void;
};

/** ポップアップの中身: 操作を選ぶ → 確かめる */
type MenuStep = "menu" | "transfer" | "kick";

/**
 * ホストの画面で、ほかの人の行の右端に置く「…」ボタン。
 * 押すとポップアップで「ホストを譲渡」「部屋からキック」を選び、確かめてから行う
 */
function HostMenuButton({
  player,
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
              {who}を部屋から外しますか？ルーム ID
              を入れれば、もう一度入れます。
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
