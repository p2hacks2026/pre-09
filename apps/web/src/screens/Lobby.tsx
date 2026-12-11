import {
  DEFAULT_PROMPT_STYLE,
  type Mode,
  type Player,
  type PlayerId,
  type PlayerName,
  PROMPT_MAX_LENGTH,
  type PromptStyle,
  ROOM_CAPACITY,
  type RoomState,
} from "@repo/shared";
import {
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Crown,
  Unplug,
} from "lucide-react";
import { Avatar } from "../avatar/Avatar";
import { isOverLimit } from "../form/LimitedTextarea";
import { Screen } from "../layout/Screen";
import { MODE_INFO, MODES, shiftMode } from "../modes";
import { formatRoomId, isDiscordRoom, type Room } from "../room";
import "./Lobby.css";
import { DiscordSettings } from "./lobby/DiscordSettings";
import { HostMenuButton } from "./lobby/HostMenuButton";
import { PromptStyleField } from "./lobby/PromptStyleField";
import { RenameButton } from "./lobby/RenameButton";
import { useCustomPromptDraft } from "./lobby/useCustomPromptDraft";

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
  /** ホストが、お題の出し方を選ぶ */
  onSetPromptStyle: (style: PromptStyle) => void;
  /** ホストが、お題を書く（打つのが止まってから送る） */
  onSetCustomPrompt: (text: string) => void;
  /** Discord の部屋で、ホストが VC のチャットに送るかを選ぶ */
  onSetChannelPost: (enabled: boolean) => void;
  /** Discord の部屋で、Bot（このアプリ）をサーバーに追加する Discord の画面を開く */
  onAddDiscordBot: () => void;
  /** Discord の部屋で、Bot がサーバーに入ったかをサーバーに確かめ直してもらう */
  onCheckDiscordBot: () => void;
};

/** ホストを一番上にし、そのあとは入った順のまま並べる */
const hostFirst = (players: Player[]) =>
  [...players].sort((a, b) => Number(b.isHost) - Number(a.isHost));

/**
 * 待機（lobby）。PC・横向きのタブレットでは左右 6:4 に分け、左にルーム ID とモード、右に参加者を出す。
 * 縦向きのタブレットとスマホでは、ルーム ID → モード → 参加者の順に縦に並べる。
 * Discord の部屋では、ルーム ID の代わりに「VC のチャットに送る」の切り替えを出す（送れない場所では出さない）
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
  onSetPromptStyle,
  onSetCustomPrompt,
  onSetChannelPost,
  onAddDiscordBot,
  onCheckDiscordBot,
}: Props) {
  const discordRoom = isDiscordRoom(room);
  // モードとお題の出し方はサーバーが持ち、ホストが切り替えると全員の画面がそろって変わる
  const mode = roomState?.mode ?? "casual";
  const info = MODE_INFO[mode];
  const promptStyle = roomState?.promptStyle ?? "none";
  const members = hostFirst(roomState?.players ?? []);
  const isHost = members.some((m) => m.id === room.playerId && m.isHost);
  const slots = Array.from({ length: ROOM_CAPACITY }, (_, i) => members[i]);
  const customPrompt = useCustomPromptDraft(
    roomState?.customPrompt ?? null,
    isHost,
    onSetCustomPrompt,
  );
  // 「はじめる」を押せるかは、手元の文で決める（30 文字を超えた文はサーバーが受け付けず、古い文のまま始まってしまうため）
  const promptProblem =
    promptStyle !== "host"
      ? null
      : isOverLimit(customPrompt.text.trim(), PROMPT_MAX_LENGTH)
        ? `お題を ${PROMPT_MAX_LENGTH} 文字までにしてください`
        : customPrompt.text.trim() === ""
          ? "お題を入れてください"
          : null;

  return (
    <Screen
      actionsAlign="center"
      actions={
        isHost ? (
          promptProblem ? (
            // 押せない理由を、ボタンの中に出す（ボタンの高さを変えないため）
            <button type="button" className="btn start-button" disabled>
              {promptProblem}
            </button>
          ) : (
            <button
              type="button"
              className="btn start-button"
              onClick={() => {
                // 送っていないお題を先に送る。WebSocket は順番どおり届くので、サーバーは新しいお題で始める
                customPrompt.flush();
                onStart();
              }}
            >
              はじめる
            </button>
          )
        ) : (
          // ホストでない人の画面でも、同じ大きさにしてそろえる
          <button type="button" className="btn start-button" disabled>
            ホストが始めるのを待っています
          </button>
        )
      }
    >
      <div
        className={
          discordRoom && !roomState?.discord?.canPost
            ? "lobby no-room"
            : "lobby"
        }
      >
        {discordRoom ? (
          roomState?.discord?.canPost && (
            <DiscordSettings
              postToChannel={roomState.discord.postToChannel}
              botInGuild={roomState.discord.botInGuild}
              isHost={isHost}
              onChangePostToChannel={onSetChannelPost}
              onAddBot={onAddDiscordBot}
              onCheckBot={onCheckDiscordBot}
            />
          )
        ) : (
          <section className="card lobby-room">
            <div className="hint room-code-label">ルーム ID</div>
            {/* 口で伝えるためのもの。コピーボタンや共有ボタンは作らない（CLAUDE.md の判断の基準） */}
            <div className="room-code">{formatRoomId(room.roomId)}</div>
            <p className="hint room-code-note">
              {isHost
                ? "このルーム ID を、一緒に遊ぶ人に口で伝えてください。"
                : "まだ来ていない人には、このルーム ID を口で伝えてください。"}
            </p>
          </section>
        )}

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
            <div className="mode-current">
              <div className="mode-name" aria-live="polite">
                {info.label}
              </div>
              {/* いまのモードが何番目かを点で出す（いまのモードは黒い点）。名前は読み上げるので、点は読み上げない */}
              <div className="mode-dots" aria-hidden="true">
                {MODES.map((m) => (
                  <span
                    key={m}
                    className={`mode-dot${m === mode ? " current" : ""}`}
                  />
                ))}
              </div>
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
          <PromptStyleField
            style={promptStyle}
            recommended={DEFAULT_PROMPT_STYLE[mode]}
            isHost={isHost}
            text={customPrompt.text}
            onChangeStyle={onSetPromptStyle}
            onChangeText={customPrompt.change}
          />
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
                  <Avatar index={m.avatar} url={m.avatarUrl} />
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
                        discordRoom={discordRoom}
                        onTransferHost={onTransferHost}
                        onKick={onKick}
                      />
                    )
                  )}
                </li>
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: 枠の位置そのものが key
                <li key={i} className="member empty">
                  {/* 丸の大きさを、参加済みの人のアバターとそろえる（Lobby.css） */}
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
