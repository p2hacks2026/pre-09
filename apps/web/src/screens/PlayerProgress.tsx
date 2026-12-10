import type { Player, PlayerId } from "@repo/shared";
import { CircleCheck, Unplug } from "lucide-react";
import { Avatar } from "../avatar/Avatar";
import "./PlayerProgress.css";

type Props = {
  players: Player[];
  /** 自分の参加者 ID */
  me: PlayerId;
  /** 終わった人に出す言葉（「投稿済み」など） */
  doneLabel: string;
  /** まだの人に出す言葉（「考え中…」など） */
  workingLabel: string;
};

/** 投稿・コメントの待ち画面で、みんながどこまで終わったかを出す */
export function PlayerProgress({
  players,
  me,
  doneLabel,
  workingLabel,
}: Props) {
  return (
    <ul className="progress-list">
      {players.map((p) => (
        <li key={p.id} className="progress-item">
          <Avatar index={p.avatar} url={p.avatarUrl} />
          <span className="member-name">
            {p.name}
            {p.id === me && "（あなた）"}
          </span>
          {p.done ? (
            <span className="progress-status done">
              <CircleCheck size={14} aria-hidden="true" />
              {doneLabel}
            </span>
          ) : !p.connected ? (
            <span className="progress-status">
              <Unplug size={14} aria-hidden="true" />
              切断中
            </span>
          ) : (
            <span className="progress-status">{workingLabel}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
