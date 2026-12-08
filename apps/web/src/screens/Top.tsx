import { RoomIdSchema } from "@repo/shared";
import { useState } from "react";
import { ApiError, createRoom, roomExists } from "../api";
import { Screen } from "../layout/Screen";
import { normalizeRoomIdInput, type Room } from "../room";

type Props = {
  onEnter: (room: Room) => void;
};

const messageOf = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : "うまくいきませんでした。もう一度試してください。";

/** 最初の画面。部屋を作るか、ルーム ID を入れて参加する */
export function Top({ onEnter }: Props) {
  // 日本語入力の変換中に書き換えると入力が壊れるので、変換中は入力をそのまま持ち、変換が終わってから数字だけにする
  const [input, setInput] = useState("");
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const typed = normalizeRoomIdInput(input);
  const roomId = RoomIdSchema.safeParse(typed);
  const formatError =
    typed.length === 6 && !roomId.success
      ? "ルーム ID は 0 から始まりません。もう一度確かめてください。"
      : "";

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      onEnter({ roomId: await createRoom(), isCreator: true });
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  const join = async () => {
    if (!roomId.success) return;
    setBusy(true);
    setError("");
    try {
      if (await roomExists(roomId.data)) {
        onEnter({ roomId: roomId.data, isCreator: false });
        return;
      }
      setError("そのルーム ID の部屋は見つかりませんでした。");
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  };

  return (
    <Screen
      actions={
        <>
          <button
            type="button"
            className="btn ghost"
            onClick={create}
            disabled={busy}
          >
            部屋を作る
          </button>
          <button
            type="submit"
            form="join-form"
            className="btn"
            disabled={busy || !roomId.success}
          >
            参加する
          </button>
        </>
      }
    >
      <h1>部屋を作るか、ルーム ID で参加しよう</h1>
      <p className="lead">部屋を作った人の画面に、6 桁のルーム ID が出ます。</p>
      <form
        id="join-form"
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          void join();
        }}
      >
        <label htmlFor="room-id" className="field-label">
          ルーム ID
        </label>
        <input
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
        {(formatError || error) && (
          <p className="error" role="alert">
            {formatError || error}
          </p>
        )}
        <p id="room-id-hint" className="hint">
          🗣 ルーム ID は、部屋を作った人から<b>口で</b>教えてもらってください。
        </p>
      </form>
    </Screen>
  );
}
