import { Check, X } from "lucide-react";
import "./Toggle.css";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** 何のオン・オフかを書いた要素の id（読み上げで、名前として読む） */
  labelledBy: string;
  disabled?: boolean;
};

/**
 * オン・オフを切り替えるトグル。オンはオレンジにチェック、オフは灰色にバツを、つまみの中に出す。
 * 「オン」「オフ」の文字は出さない（何のオン・オフかは、横に置いた文で分かるようにする）
 */
export function Toggle({ checked, onChange, labelledBy, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      className={checked ? "toggle on" : "toggle"}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob">
        {checked ? (
          <Check size={16} strokeWidth={3} aria-hidden="true" />
        ) : (
          <X size={16} strokeWidth={3} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
