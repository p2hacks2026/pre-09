import { PLAYER_NAME_MAX_LENGTH } from "@repo/shared";
import type { RefObject } from "react";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
};

/** 名前の入力欄（部屋の作成・参加と、待機画面の名前の変更で使う） */
export function NameField({ inputRef, value, onChange }: Props) {
  return (
    <div>
      <label htmlFor="player-name" className="field-label">
        あなたの名前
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
