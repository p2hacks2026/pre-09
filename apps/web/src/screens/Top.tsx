import { PlayerNameSchema, type RoomId, RoomIdSchema } from "@repo/shared";
import {
  CircleQuestionMark,
  RefreshCw,
  Settings,
  SquareArrowRightEnter,
  SquarePlus,
} from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { ApiError, createRoom, joinRoom } from "../api";
import character from "../assets/character.webp";
import logo from "../assets/logo.webp";
import { isNameOverLimit, NameField } from "../form/NameField";
import { BuildInfo } from "../layout/BuildInfo";
import { HelpMenu } from "../layout/HelpMenu";
import { HowToPlay } from "../layout/HowToPlay";
import { LegalNotice } from "../layout/LegalDocs";
import { Modal } from "../layout/Modal";
import { Screen } from "../layout/Screen";
import { SettingsDialog } from "../layout/SettingsDialog";
import { applyUpdate, usePwa } from "../pwa";
import { editRoomIdInput, normalizeRoomIdInput, type Room } from "../room";
import { loadLastName, saveLastName } from "../session";
import { useSettings } from "../settings";
import "./Top.css";

type Props = {
  onEnter: (room: Room) => void;
  /** 部屋に戻れなかったときなどのお知らせ */
  notice?: string;
  /** ルームの URL で開いたときのルーム ID。はじめから、これを入れた「ルームに参加」のポップアップを出す */
  invitedRoomId: RoomId | null;
  /** 開いているポップアップを閉じたとき（ルームの URL で開いたことを忘れる） */
  onInviteClose: () => void;
};

/** 開いているポップアップ */
type Panel = "create" | "join";

const messageOf = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : "うまくいきませんでした。もう一度試してください。";

/**
 * 最初の画面。キャラクターとロゴの下に「ルームを作成」「ルームに参加」を並べ、押すとポップアップで入力してもらう。
 * その下に「遊び方」「設定」を左右に分けて置く。
 * スマホでは縦に、PC では左にロゴとボタン、右にキャラクターを並べる
 */
export function Top({ onEnter, notice, invitedRoomId, onInviteClose }: Props) {
  const [panel, setPanel] = useState<Panel | null>(
    invitedRoomId ? "join" : null,
  );
  // 新しいバージョンがあるか（PWA）。遊んでいる途中に入れ替えないよう、トップ画面にいるときだけ知らせる
  const { needRefresh } = usePwa();
  const [howToOpen, setHowToOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // 作成と参加を切り替えても、入れた名前は残す
  // 前に使った名前を、はじめから入れておく（部屋から抜けて入り直すとき、入れ直さなくてよいように）
  const [name, setName] = useState(loadLastName);
  const close = () => {
    setPanel(null);
    onInviteClose();
  };

  return (
    <Screen>
      <div className="top">
        {/* 飾りの絵なので、読み上げでは飛ばす */}
        <img
          className="top-character"
          src={character}
          alt=""
          width={670}
          height={960}
        />
        <div className="top-main">
          <h1 className="brand-title">
            <img src={logo} alt="ミカタ！" width={800} height={320} />
          </h1>
          <div className="top-menu">
            {needRefresh && (
              <div className="top-update" role="status">
                <span>新しいバージョンがあります</span>
                <button
                  type="button"
                  className="btn small top-update-button"
                  onClick={applyUpdate}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  更新
                </button>
              </div>
            )}
            {notice && (
              <p className="error" role="status">
                {notice}
              </p>
            )}
            <button
              type="button"
              className="btn top-button"
              aria-haspopup="dialog"
              onClick={() => setPanel("create")}
            >
              <SquarePlus className="top-button-icon" aria-hidden="true" />
              ルームを作成
            </button>
            <button
              type="button"
              className="btn top-button"
              aria-haspopup="dialog"
              onClick={() => setPanel("join")}
            >
              <SquareArrowRightEnter
                className="top-button-icon"
                aria-hidden="true"
              />
              ルームに参加
            </button>
            <div className="top-sub-menu">
              <button
                type="button"
                className="btn ghost top-sub-button"
                aria-haspopup="dialog"
                onClick={() => setHowToOpen(true)}
              >
                <CircleQuestionMark
                  className="top-button-icon"
                  aria-hidden="true"
                />
                遊び方
              </button>
              <button
                type="button"
                className="btn ghost top-sub-button"
                aria-haspopup="dialog"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings className="top-button-icon" aria-hidden="true" />
                設定
              </button>
            </div>
          </div>
        </div>
      </div>
      <BuildInfo />
      <HelpMenu />
      <Modal
        open={howToOpen}
        onClose={() => setHowToOpen(false)}
        title="遊び方"
      >
        {/* 開くたびに 1 ページ目から見せるため、閉じているあいだは出さない */}
        {howToOpen && <HowToPlay />}
      </Modal>
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <Modal open={panel === "create"} onClose={close} title="ルームを作成">
        {/* 閉じたら中身を消し、次に開いたときにエラーなどが残らないようにする */}
        {panel === "create" && (
          <CreatePanel name={name} onNameChange={setName} onEnter={onEnter} />
        )}
      </Modal>
      <Modal open={panel === "join"} onClose={close} title="ルームに参加">
        {panel === "join" && (
          <JoinPanel
            initialRoomId={invitedRoomId ?? ""}
            name={name}
            onNameChange={setName}
            onEnter={onEnter}
          />
        )}
      </Modal>
    </Screen>
  );
}

type PanelProps = {
  name: string;
  onNameChange: (name: string) => void;
  onEnter: (room: Room) => void;
};

/** 「ルームを作成」のポップアップの中身: 名前を入れて作成する */
function CreatePanel({ name, onNameChange, onEnter }: PanelProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const playerName = PlayerNameSchema.safeParse(name);
    if (!playerName.success) {
      setError("あなたの名前を入れてください。");
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const room = await createRoom(playerName.data);
      saveLastName(playerName.data);
      onEnter(room);
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <form className="modal-form" onSubmit={submit}>
      <NameField
        inputRef={nameRef}
        value={name}
        onChange={(v) => {
          setError("");
          onNameChange(v);
        }}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <LegalNotice action="作成" />
      <button
        type="submit"
        className="btn modal-submit"
        disabled={busy || isNameOverLimit(name)}
      >
        作成
      </button>
    </form>
  );
}

/**
 * ルーム ID の入力欄の、画面の横の位置 clientX にいちばん近い、数字のあいだの位置。
 * 数字は同じ幅（tabular-nums）で真ん中にそろえているので、同じ字の幅を測って割り出す
 */
function caretAtPoint(el: HTMLInputElement, clientX: number): number {
  const text = el.value;
  if (!text) return 0;
  const style = getComputedStyle(el);
  const probe = document.createElement("span");
  probe.textContent = text;
  Object.assign(probe.style, {
    position: "absolute",
    visibility: "hidden",
    whiteSpace: "pre",
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fontVariantNumeric: style.fontVariantNumeric,
    letterSpacing: style.letterSpacing,
  });
  // プライバシーモードでは丸で表示していて、数字と幅が違うので、測るほうも同じ丸にする
  probe.style.setProperty(
    "-webkit-text-security",
    style.getPropertyValue("-webkit-text-security"),
  );
  document.body.append(probe);
  const textWidth = probe.getBoundingClientRect().width;
  probe.remove();
  const rect = el.getBoundingClientRect();
  const left =
    rect.left +
    parseFloat(style.borderLeftWidth) +
    parseFloat(style.paddingLeft);
  const right =
    rect.right -
    parseFloat(style.borderRightWidth) -
    parseFloat(style.paddingRight);
  const start = left + (right - left - textWidth) / 2;
  const index = Math.round(((clientX - start) / textWidth) * text.length);
  return Math.min(Math.max(index, 0), text.length);
}

/** 「ルームに参加」のポップアップの中身: ルーム ID と名前を入れて参加する */
function JoinPanel({
  initialRoomId,
  name,
  onNameChange,
  onEnter,
}: PanelProps & {
  /** はじめから入れておくルーム ID（ルームの URL で開いたとき） */
  initialRoomId: string;
}) {
  const { privacyMode } = useSettings();
  // 日本語入力の変換中に書き換えると入力が壊れるので、変換中は入力をそのまま持ち、変換が終わってから数字だけにする
  const [input, setInput] = useState(initialRoomId);
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const roomIdRef = useRef<HTMLInputElement>(null);
  // 入力欄に指が触れたときの位置と時刻（タップか、長押し・スクロールかを見分ける）
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  );
  const nameRef = useRef<HTMLInputElement>(null);
  /**
   * 入力欄の中身を、数字だけにして入れる（途中に打った数字は上書きする）。
   * 中身とカーソルは、ここで入力欄に直接入れておく。React に入れ替えさせると、カーソルが末尾に飛ぶため
   * （前と同じ数字で上書きしたときは、中身が変わらず描き直しも起きないので、あとから戻すこともできない）
   */
  const applyRoomIdInput = (el: HTMLInputElement) => {
    const edited = editRoomIdInput(
      el.value,
      el.selectionStart ?? el.value.length,
      normalizeRoomIdInput(input).length,
    );
    el.value = edited.value;
    el.setSelectionRange(edited.caret, edited.caret);
    setInput(edited.value);
  };

  const typed = normalizeRoomIdInput(input);
  const roomId = RoomIdSchema.safeParse(typed);
  const formatError =
    typed.length === 6 && !roomId.success
      ? "ルーム ID は 0 から始まりません。もう一度確かめてください。"
      : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!roomId.success) {
      setError("ルーム ID は 6 桁の数字です。");
      roomIdRef.current?.focus();
      return;
    }
    const playerName = PlayerNameSchema.safeParse(name);
    if (!playerName.success) {
      setError("あなたの名前を入れてください。");
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const room = await joinRoom(roomId.data, playerName.data);
      saveLastName(playerName.data);
      onEnter(room);
      return;
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <form className="modal-form" onSubmit={submit}>
      <div>
        <label htmlFor="room-id" className="field-label">
          ルーム ID
        </label>
        <input
          ref={roomIdRef}
          id="room-id"
          // プライバシーモードでは、入れた数字を丸で表示する
          className={privacyMode ? "room-id-input masked" : "room-id-input"}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          placeholder="6 桁の数字"
          value={input}
          onChange={(e) => {
            // 前に入れたルーム ID のエラーが、入れ直したあとも残らないように消す
            setError("");
            if (composing) setInput(e.target.value);
            else applyRoomIdInput(e.target);
          }}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={(e) => {
            setComposing(false);
            applyRoomIdInput(e.currentTarget);
          }}
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current =
              e.touches.length === 1 && t
                ? { x: t.clientX, y: t.clientY, time: Date.now() }
                : null;
          }}
          onTouchEnd={(e) => {
            // iPhone の Safari は、タップしたカーソルを単語のはじめか終わりにしか置かず、数字だけのルーム ID では
            // 途中に置けない。間違えた数字を打ち直せるよう、タップしたところにいちばん近い数字のあいだに置く。
            // Safari に置かせてから置き直すと、一瞬末尾に出るので、Safari の動き（カーソルを置く・クリック）を止めて、
            // フォーカスもカーソルもこちらで置く。長押し（範囲の選択・虫眼鏡）と、指を動かしたときはそのまま
            const start = touchStartRef.current;
            touchStartRef.current = null;
            const t = e.changedTouches[0];
            if (!start || !t || composing) return;
            const moved = Math.hypot(t.clientX - start.x, t.clientY - start.y);
            if (moved > 10 || Date.now() - start.time > 400) return;
            const el = e.currentTarget;
            e.preventDefault();
            el.focus();
            const caret = caretAtPoint(el, t.clientX);
            el.setSelectionRange(caret, caret);
          }}
        />
      </div>
      <NameField
        inputRef={nameRef}
        value={name}
        onChange={(v) => {
          setError("");
          onNameChange(v);
        }}
      />
      {(formatError || error) && (
        <p className="error" role="alert">
          {formatError || error}
        </p>
      )}
      <LegalNotice action="参加" />
      <button
        type="submit"
        className="btn modal-submit"
        disabled={
          busy || typed.length < 6 || !!formatError || isNameOverLimit(name)
        }
      >
        参加
      </button>
    </form>
  );
}
