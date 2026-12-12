import type { Player, PlayerId } from "@repo/shared";
import {
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Avatar } from "../avatar/Avatar";
import "./ReadyPlayers.css";

/** マウスを乗せてから、最初の吹き出しを出すまでの時間（ms）。通り過ぎただけのときに出さないため */
const TIP_DELAY_MS = 300;

/** 吹き出しを消してからこの時間のうちに、またアイコンに乗せたら、待たずに出す（ms） */
const TIP_WARM_MS = 300;

/** 吹き出しと画面の左右の端のあいだに空ける距離（px） */
const TIP_MARGIN = 8;

type Props = {
  players: readonly Player[];
};

/**
 * 「準備OK」を押した人が分かる、参加者のアイコンの並び。まだ押していない人は薄くする。
 * PC でマウスを乗せると、アイコンの上に名前の吹き出しを出す。
 * 最初の 1 つは少し待ってからふわっと出し、続けて隣のアイコンに移ったときは、待たずにすぐ出す（マウスの動きに遅れないように）
 */
export function ReadyPlayers({ players }: Props) {
  // 名前を出している人。instant なら、ふわっと出さずにすぐ出す
  const [tip, setTip] = useState<{ id: PlayerId; instant: boolean } | null>(
    null,
  );
  const timer = useRef<number | undefined>(undefined);
  /** 最後に吹き出しを消した時刻 */
  const hiddenAt = useRef(Number.NEGATIVE_INFINITY);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const enter = (e: PointerEvent, id: PlayerId) => {
    // タッチでは、指を離したあとも残って見えるので出さない
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(timer.current);
    if (performance.now() - hiddenAt.current < TIP_WARM_MS) {
      setTip({ id, instant: true });
      return;
    }
    timer.current = window.setTimeout(
      () => setTip({ id, instant: false }),
      TIP_DELAY_MS,
    );
  };
  const leave = () => {
    window.clearTimeout(timer.current);
    if (tip) hiddenAt.current = performance.now();
    setTip(null);
  };

  return (
    <ul className="ready-players" aria-label="準備OKを押した人">
      {players.map((p) => (
        <li
          key={p.id}
          className={p.done ? "ready-player done" : "ready-player"}
          onPointerEnter={(e) => enter(e, p.id)}
          onPointerLeave={leave}
        >
          <Avatar index={p.avatar} url={p.avatarUrl} size={32} />
          <span className="visually-hidden">
            {`${p.name}（${p.done ? "準備OK" : p.connected ? "まだ" : "切断中"}）`}
          </span>
          {tip?.id === p.id && <NameTip name={p.name} instant={tip.instant} />}
        </li>
      ))}
    </ul>
  );
}

/** アイコンの上に出す、名前の吹き出し。名前は読み上げ用の文にもあるので、読み上げない */
function NameTip({ name, instant }: { name: string; instant: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  // 右端のアイコンで名前が長いと画面からはみ出すので、そのぶん中に寄せる。しっぽはアイコンの真上のままにする。
  // 大きさを変えるアニメーションの途中でも正しく測れるよう、offsetWidth を使う
  useLayoutEffect(() => {
    const el = ref.current;
    const icon = el?.parentElement?.getBoundingClientRect();
    if (!el || !icon) return;
    const center = icon.left + icon.width / 2;
    const half = el.offsetWidth / 2;
    const right = document.documentElement.clientWidth - TIP_MARGIN;
    const shift =
      Math.min(0, right - (center + half)) +
      Math.max(0, TIP_MARGIN - (center - half));
    el.style.setProperty("--shift", `${shift}px`);
  });
  return (
    <span
      ref={ref}
      className={instant ? "ready-tip instant" : "ready-tip"}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
