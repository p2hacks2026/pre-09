import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

/** 長押しとみなす長さ（ms） */
const HOLD_MS = 2000;

type Props = {
  children: ReactNode;
  /** 長押しできることの説明。ボタンの中に小さく出す */
  hint: string;
  disabled?: boolean;
  onHold: () => void;
};

/**
 * 2 秒押し続けると onHold になる、灰色のボタン。押しているあいだ、左から右へ色がたまる。途中で離したら何もしない。
 * 見た目は ReadyActions.css。キーボードでも、Enter か Space を押し続けて使える
 */
export function HoldButton({ children, hint, disabled, onHold }: Props) {
  const [charging, setCharging] = useState(false);
  // 押しているあいだだけ入れる
  const timer = useRef<number | undefined>(undefined);
  // 押しているあいだに状態が変わっても、終わったときの新しい onHold を呼ぶ
  const onHoldRef = useRef(onHold);
  onHoldRef.current = onHold;

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setCharging(false);
  };
  const begin = () => {
    // キーを押し続けると何度も届くので、2 回目からは無視する
    if (disabled || timer.current !== undefined) return;
    setCharging(true);
    timer.current = window.setTimeout(() => {
      stop();
      onHoldRef.current();
    }, HOLD_MS);
  };

  // 押しているあいだに、次に進んでボタンがなくなったり、接続が切れて押せなくなったりしたら、やめる
  useEffect(() => {
    if (!disabled) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setCharging(false);
  }, [disabled]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const isPressKey = (e: KeyboardEvent) => e.key === "Enter" || e.key === " ";

  return (
    <button
      type="button"
      className={`btn hold-button${charging ? " charging" : ""}`}
      style={{ "--hold-ms": `${HOLD_MS}ms` } as CSSProperties}
      disabled={disabled}
      onPointerDown={(e: PointerEvent) => {
        if (e.button === 0) begin();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if (!isPressKey(e)) return;
        e.preventDefault();
        begin();
      }}
      onKeyUp={(e) => {
        if (!isPressKey(e)) return;
        e.preventDefault();
        stop();
      }}
      onBlur={stop}
      // Android で長押ししたときのメニューを出さない
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold-button-fill" aria-hidden="true" />
      <span>{children}</span>
      <span className="hold-button-hint">{hint}</span>
    </button>
  );
}
