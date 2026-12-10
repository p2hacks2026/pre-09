import { Timer } from "lucide-react";
import { useEffect, useState } from "react";
import "./Countdown.css";

type Props = {
  /** 締め切りの時刻（UNIX 時間のミリ秒）。制限時間がなければ（アイデアハック）null */
  deadline: number | null;
};

/** 残りの時間が、この秒数より少なくなったら色を変える（点滅はさせない） */
const SOON_SECONDS = 30;

/** フェーズの制限時間の残り。制限時間がなければ何も出さない */
export function Countdown({ deadline }: Props) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [deadline]);

  if (deadline === null) return null;
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <p className={left <= SOON_SECONDS ? "countdown soon" : "countdown"}>
      <Timer size={16} aria-hidden="true" />
      残り <span className="countdown-time">{text}</span>
    </p>
  );
}
