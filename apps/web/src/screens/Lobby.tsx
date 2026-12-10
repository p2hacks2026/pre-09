import {
  CustomPromptSchema,
  DEFAULT_PROMPT_STYLE,
  type Mode,
  type Player,
  type PlayerId,
  type PlayerName,
  PlayerNameSchema,
  PROMPT_MAX_LENGTH,
  type PromptStyle,
  PromptStyleSchema,
  ROOM_CAPACITY,
  type RoomState,
} from "@repo/shared";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleUserRound,
  Crown,
  Ellipsis,
  Pencil,
  Plus,
  Unplug,
  UserX,
} from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import recommendBubble from "../assets/recommend-bubble.svg";
import { Avatar } from "../avatar/Avatar";
import { isOverLimit } from "../form/LimitedTextarea";
import { NameField } from "../form/NameField";
import { Toggle } from "../form/Toggle";
import { Modal } from "../layout/Modal";
import { Screen } from "../layout/Screen";
import { MODE_INFO, PROMPT_STYLE_LABEL, shiftMode } from "../modes";
import { formatRoomId, isDiscordRoom, type Room } from "../room";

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

/** お題を打つのが止まってから、サーバーに送るまでの時間 */
const CUSTOM_PROMPT_SEND_DELAY_MS = 500;

/**
 * 「アプリをサーバーに追加」を押したあと、Bot が入ったかをサーバーに確かめ直してもらう間隔と、続ける時間。
 * 追加は Discord の画面で行うので、終わったことがこの画面には届かないため。
 * サーバーも短い間に何度も Discord に確かめないようにしている（apps/worker の roomConfig.ts）
 */
const BOT_RECHECK_INTERVAL_MS = 5 * 1000;
const BOT_RECHECK_DURATION_MS = 3 * 60 * 1000;

/**
 * ホストが書いているお題。手元の文を正にし、サーバーから届いた文で、打っている途中の文を上書きしない
 * （日本語入力の変換中に文字が消えないように）。サーバーの文を使うのは、はじめに出すときと、ホストを譲られたときだけ。
 * 打つのが止まってから送り、上限を超えている文は送らない。flush は送っていない文をすぐ送る（「はじめる」の前に使う）
 */
function useCustomPromptDraft(
  serverText: string | null,
  isHost: boolean,
  onSend: (text: string) => void,
) {
  // null は、まだ手元で打っていない（サーバーの文を出す）
  const [draft, setDraft] = useState<string | null>(null);
  // ホストでなくなったら手元の文を捨て、次にホストになったらサーバーの文から始める
  const [wasHost, setWasHost] = useState(isHost);
  if (wasHost !== isHost) {
    setWasHost(isHost);
    setDraft(null);
  }

  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sendRef = useRef(onSend);
  sendRef.current = onSend;

  const flush = () => {
    clearTimeout(timer.current);
    if (pending.current !== null) sendRef.current(pending.current);
    pending.current = null;
  };

  // 画面を離れるときは、送らずに捨てる（ゲームを始めるときは、先に flush している）
  useEffect(() => () => clearTimeout(timer.current), []);

  // ホストを譲ったら、送っていない文は捨てる（ホストでなくなったあとに送ると、サーバーがエラーを返すため）
  useEffect(() => {
    if (isHost) return;
    clearTimeout(timer.current);
    pending.current = null;
  }, [isHost]);

  const change = (value: string) => {
    setDraft(value);
    clearTimeout(timer.current);
    const parsed = CustomPromptSchema.safeParse(value);
    pending.current = parsed.success ? parsed.data : null;
    if (pending.current !== null) {
      timer.current = setTimeout(flush, CUSTOM_PROMPT_SEND_DELAY_MS);
    }
  };

  return { text: draft ?? serverText ?? "", change, flush };
}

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
            <div className="hint">ルーム ID</div>
            {/* 口で伝えるためのもの。コピーボタンや共有ボタンは作らない（CLAUDE.md の判断の基準） */}
            <div className="room-code">{formatRoomId(room.roomId)}</div>
            <p className="hint">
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

type DiscordSettingsProps = {
  postToChannel: boolean;
  botInGuild: boolean | null;
  isHost: boolean;
  onChangePostToChannel: (enabled: boolean) => void;
  onAddBot: () => void;
  onCheckBot: () => void;
};

/**
 * Discord の部屋の設定（待機画面の、Web 版ではルーム ID を出す場所）。
 * 「チャットに写真とコメントを残す」は、本人のコメントをひっくり返したときに、写真とコメントを VC のチャットに送るか。
 * ホストだけが切り替えられ、ほかの人はいまの設定が見えるだけ。
 * 送った写真はチャットに残り、ゲームに参加していない人にも見えるので、そのことも出す。
 * オンのときは、Bot（このアプリ）がサーバーに入っているかを出し、入っていなければ追加のボタンを出す
 */
function DiscordSettings({
  postToChannel,
  botInGuild,
  isHost,
  onChangePostToChannel,
  onAddBot,
  onCheckBot,
}: DiscordSettingsProps) {
  return (
    <section
      className="card lobby-room lobby-discord"
      aria-labelledby="discord-settings-title"
    >
      <h2 id="discord-settings-title" className="card-title">
        Discord 設定{" "}
        {!isHost && <span className="count">（ホストが選びます）</span>}
      </h2>
      <div className="setting-row">
        <span id="channel-post-label" className="setting-label">
          チャットに写真とコメントを残す
        </span>
        <Toggle
          checked={postToChannel}
          labelledBy="channel-post-label"
          disabled={!isHost}
          onChange={onChangePostToChannel}
        />
      </div>
      <p className="hint">
        オンにすると、本人のコメントをひっくり返したときに、写真とコメントを VC
        のチャットに送ります。チャンネルが見える人は、ゲームのあとも見られます。
      </p>
      {postToChannel && (
        <BotStatus
          botInGuild={botInGuild}
          onAddBot={onAddBot}
          onCheckBot={onCheckBot}
        />
      )}
    </section>
  );
}

type BotStatusProps = {
  botInGuild: boolean | null;
  onAddBot: () => void;
  onCheckBot: () => void;
};

/**
 * Bot（このアプリ）がサーバーに入っているか。入っていなければ、追加する Discord の画面を開くボタンを出す。
 * 追加が終わったことはこの画面に届かないので、押してからしばらくと、画面に戻ってきたときに、確かめ直してもらう。
 * 確かめられていないとき（null）は何も出さない
 */
function BotStatus({ botInGuild, onAddBot, onCheckBot }: BotStatusProps) {
  // 追加のボタンを押してから、確かめ直しを続ける期限
  const [recheckUntil, setRecheckUntil] = useState(0);
  const missing = botInGuild === false;
  const onCheckBotRef = useRef(onCheckBot);
  useEffect(() => {
    onCheckBotRef.current = onCheckBot;
  });

  // 追加の画面から戻ってきたとき（画面が前に出たとき）に確かめ直す
  useEffect(() => {
    if (!missing) return;
    const check = () => {
      if (document.visibilityState === "visible") onCheckBotRef.current();
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [missing]);

  // 追加のボタンを押してからしばらくは、一定の間隔で確かめ直す
  useEffect(() => {
    if (!missing || recheckUntil === 0) return;
    const timer = window.setInterval(() => {
      if (Date.now() > recheckUntil) {
        window.clearInterval(timer);
        return;
      }
      onCheckBotRef.current();
    }, BOT_RECHECK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [missing, recheckUntil]);

  if (botInGuild === true) {
    return (
      <p className="bot-status">
        <CircleCheck size={18} className="bot-status-icon" aria-hidden="true" />
        既にアプリがサーバーに追加されています
      </p>
    );
  }
  if (!missing) return null;
  return (
    <div className="bot-add">
      <button
        type="button"
        className="btn small"
        onClick={() => {
          setRecheckUntil(Date.now() + BOT_RECHECK_DURATION_MS);
          onAddBot();
        }}
      >
        <Plus size={18} aria-hidden="true" />
        アプリをサーバーに追加
      </button>
      <p className="hint">
        アプリがサーバーに追加されていないので、まだチャットに送れません。追加できるのは、サーバーを管理する権限がある人です。
      </p>
    </div>
  );
}

type PromptStyleFieldProps = {
  style: PromptStyle;
  /** いまのモードのはじめの出し方。このボタンの上に「オススメ！」の吹き出しを出す（ホストがほかを選んでも動かさない） */
  recommended: PromptStyle;
  isHost: boolean;
  /** ホストが書いているお題（手元の文） */
  text: string;
  onChangeStyle: (style: PromptStyle) => void;
  onChangeText: (text: string) => void;
};

/**
 * お題の出し方の切り替え（なし・ランダム・ホストが決める）と、その下の 1 行。
 * ホスト以外は切り替えを押せず、いまの出し方が見えるだけ。ホストが書いたお題は、ホストにしか出さない。
 * 下の 1 行は、出し方が変わっても高さを変えない
 */
function PromptStyleField({
  style,
  recommended,
  isHost,
  text,
  onChangeStyle,
  onChangeText,
}: PromptStyleFieldProps) {
  const over = isOverLimit(text.trim(), PROMPT_MAX_LENGTH);
  return (
    <div className="lobby-prompt">
      <div className="lobby-prompt-head">
        <span id="prompt-style-title" className="lobby-prompt-title">
          お題
        </span>
        <fieldset
          className="segmented"
          aria-labelledby="prompt-style-title"
          disabled={!isHost}
        >
          {PromptStyleSchema.options.map((s) => (
            // 吹き出しは label のとなりに置く（選んでいるボタンにマウスを乗せたときの filter が、吹き出しにかからないように）
            <span key={s} className="segmented-item">
              <label>
                <input
                  type="radio"
                  name="prompt-style"
                  checked={style === s}
                  onChange={() => onChangeStyle(s)}
                />
                {PROMPT_STYLE_LABEL[s]}
                {/* 吹き出しは読み上げないので、どれがオススメかは文で伝える */}
                {s === recommended && (
                  <span className="visually-hidden">（オススメ）</span>
                )}
              </label>
              {s === recommended && (
                // モードが変わって別のボタンに移ると作り直されるので、そのたびにふわっと出る
                <span className="recommend-bubble appear" aria-hidden="true">
                  <img src={recommendBubble} alt="" />
                  <span className="recommend-bubble-text">オススメ！</span>
                </span>
              )}
            </span>
          ))}
        </fieldset>
      </div>
      <div className="lobby-prompt-body">
        {style === "host" && isHost ? (
          <div className="prompt-input">
            <input
              type="text"
              aria-label="お題"
              aria-describedby="prompt-count"
              aria-invalid={over}
              placeholder="お題を入れてください"
              // 上限を超えても少しは打てるようにし、日本語入力の変換中に文字が消えないようにする（LimitedTextarea と同じ）
              maxLength={PROMPT_MAX_LENGTH + 15}
              value={text}
              onChange={(e) => onChangeText(e.target.value)}
            />
            <span
              id="prompt-count"
              className={`char-count${over ? " over" : ""}`}
            >
              {text.trim().length} / {PROMPT_MAX_LENGTH}
            </span>
          </div>
        ) : (
          <p className="lobby-prompt-note">
            {style === "host"
              ? "ホストがお題を決めます。はじめると出ます。"
              : style === "random"
                ? "お題をランダムに選びます"
                : "お題はなし！好きな写真を選ぼう！"}
          </p>
        )}
      </div>
    </div>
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
function HostMenuButton({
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
