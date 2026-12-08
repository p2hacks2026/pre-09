import { Screen } from "../layout/Screen";

type Props = {
  onFinish: () => void;
};

/** 結果（result）。一覧なのでスクロールしてよい。中身は #41 で作る。いまは画面の枠だけ */
export function Result({ onFinish }: Props) {
  return (
    <Screen
      actions={
        <button type="button" className="btn" onClick={onFinish}>
          トップに戻る
        </button>
      }
    >
      <h1>出てきた視点</h1>
      <p className="lead">
        一つの写真に、こんなにたくさんの見え方がありました。
      </p>
      <p className="placeholder">ここに写真ごとの視点が並びます</p>
    </Screen>
  );
}
