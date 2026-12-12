import { type PlayerName, PlayerNameSchema } from "@repo/shared";
import { Pencil } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { isNameOverLimit, NameField } from "../../form/NameField";
import { Modal } from "../../layout/Modal";

type RenameButtonProps = {
  name: string;
  onRename: (name: PlayerName) => void;
};

/** 自分の行の右端に置く、名前を変えるボタン。押すとポップアップで新しい名前を入れてもらう */
export function RenameButton({ name, onRename }: RenameButtonProps) {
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
      <button
        type="submit"
        className="btn modal-submit"
        disabled={isNameOverLimit(value)}
      >
        変更
      </button>
    </form>
  );
}
