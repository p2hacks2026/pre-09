import {
  PLAYER_NAME_MAX_LENGTH,
  PlayerNameSchema,
  RoomIdSchema,
} from "@repo/shared";
import {
  type FormEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { ApiError, createRoom, roomExists } from "../api";
import { Screen } from "../layout/Screen";
import { normalizeRoomIdInput, type Room } from "../room";

type Props = {
  onEnter: (room: Room) => void;
};

/** 開いている吹き出し */
type Panel = "create" | "join";

const messageOf = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : "うまくいきませんでした。もう一度試してください。";

/**
 * 最初の画面。タイトルの下に「ルームを作成」「ルームに参加」を並べ、押したボタンから吹き出しを出す。
 * PC の幅ではボタンが左に寄り、吹き出しは右に出る。スマホでは押したボタンのすぐ下に出る
 */
export function Top({ onEnter }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  // 吹き出しを切り替えても、入れた名前は残す
  const [name, setName] = useState("");

  const toggle = (p: Panel) =>
    setPanel((current) => (current === p ? null : p));

  return (
    <Screen>
      <div className="top">
        {/* あとでロゴにする */}
        <h1 className="brand-title">ミカタ</h1>
        <div className={`top-menu${panel ? ` open-${panel}` : ""}`}>
          <button
            type="button"
            className={`btn top-button top-create${panel === "create" ? "" : " ghost"}`}
            aria-expanded={panel === "create"}
            aria-controls="top-panel"
            onClick={() => toggle("create")}
          >
            ルームを作成
          </button>
          <button
            type="button"
            className={`btn top-button top-join${panel === "join" ? "" : " ghost"}`}
            aria-expanded={panel === "join"}
            aria-controls="top-panel"
            onClick={() => toggle("join")}
          >
            ルームに参加
          </button>
          {panel === "create" && (
            <CreatePanel name={name} onNameChange={setName} onEnter={onEnter} />
          )}
          {panel === "join" && (
            <JoinPanel name={name} onNameChange={setName} onEnter={onEnter} />
          )}
        </div>
      </div>
    </Screen>
  );
}

type PanelProps = {
  name: string;
  onNameChange: (name: string) => void;
  onEnter: (room: Room) => void;
};

/** 「ルームを作成」の吹き出し: 名前を入れて作成する */
function CreatePanel({ name, onNameChange, onEnter }: PanelProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => nameRef.current?.focus(), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const playerName = PlayerNameSchema.safeParse(name);
    if (!playerName.success) {
      setError("名前を入れてください。");
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      onEnter({
        roomId: await createRoom(),
        playerName: playerName.data,
        isHost: true,
      });
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <form
      id="top-panel"
      className="bubble"
      aria-label="ルームを作成"
      onSubmit={submit}
    >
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
      <button type="submit" className="btn bubble-submit" disabled={busy}>
        作成
      </button>
    </form>
  );
}

/** 「ルームに参加」の吹き出し: ルーム ID と名前を入れて参加する */
function JoinPanel({ name, onNameChange, onEnter }: PanelProps) {
  // 日本語入力の変換中に書き換えると入力が壊れるので、変換中は入力をそのまま持ち、変換が終わってから数字だけにする
  const [input, setInput] = useState("");
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const roomIdRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => roomIdRef.current?.focus(), []);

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
      setError("名前を入れてください。");
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (await roomExists(roomId.data)) {
        onEnter({
          roomId: roomId.data,
          playerName: playerName.data,
          isHost: false,
        });
        return;
      }
      setError("そのルーム ID の部屋は見つかりませんでした。");
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <form
      id="top-panel"
      className="bubble"
      aria-label="ルームに参加"
      onSubmit={submit}
    >
      <div>
        <label htmlFor="room-id" className="field-label">
          ルーム ID
        </label>
        <input
          ref={roomIdRef}
          id="room-id"
          className="room-id-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          placeholder="6 桁の数字"
          value={input}
          onChange={(e) => {
            // 前に入れたルーム ID のエラーが、入れ直したあとも残らないように消す
            setError("");
            setInput(
              composing ? e.target.value : normalizeRoomIdInput(e.target.value),
            );
          }}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={(e) => {
            setComposing(false);
            setInput(normalizeRoomIdInput(e.currentTarget.value));
          }}
          aria-describedby="room-id-hint"
        />
        <p id="room-id-hint" className="hint">
          🗣 ルーム ID は、ルームを作った人から<b>口で</b>
          教えてもらってください。
        </p>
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
      <button
        type="submit"
        className="btn bubble-submit"
        disabled={busy || typed.length < 6 || !!formatError}
      >
        参加
      </button>
    </form>
  );
}

type NameFieldProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
};

function NameField({ inputRef, value, onChange }: NameFieldProps) {
  return (
    <div>
      <label htmlFor="player-name" className="field-label">
        名前
      </label>
      <input
        ref={inputRef}
        id="player-name"
        type="text"
        autoComplete="nickname"
        spellCheck={false}
        maxLength={PLAYER_NAME_MAX_LENGTH}
        placeholder={`${PLAYER_NAME_MAX_LENGTH} 文字まで`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
