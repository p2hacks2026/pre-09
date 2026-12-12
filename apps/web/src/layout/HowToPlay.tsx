import commentImage from "../assets/howto/comment.webp";
import postImage from "../assets/howto/post.webp";
import reactionImage from "../assets/howto/reaction.webp";
import { IN_DISCORD } from "../discord";
import { MODE_INFO, MODES, PROMPT_STYLE_LABEL } from "../modes";
import "./HowToPlay.css";

// 遊び方の本文。ヘルプ（HelpMenu・HeaderHelpButton）の「遊び方」から、大きなポップアップで出す。
// 流れはアプリの動きに合わせる。進み方やフェーズを変えたら、ここも直す。
// 制限時間や人数のような仮の値は書かない（変わったときに文がずれるため）

const { none, random, host } = PROMPT_STYLE_LABEL;

/** 後ろに文をつなぐため、文の終わりの記号がなければ「。」を足す */
function withPeriod(text: string): string {
  return /[。！？!?]$/.test(text) ? text : `${text}。`;
}

/**
 * 遊び方の手順の下に置くイラスト（チームで描いた絵）。説明の文と同じことを描いているので、読み上げない（alt は空）。
 * width・height は絵の大きさ（画面では CSS で縮める。読み込む前から場所を取っておくため）
 */
function HowToImage({
  src,
  width,
  height,
}: {
  src: string;
  width: number;
  height: number;
}) {
  return (
    <img
      className="howto-image"
      src={src}
      alt=""
      width={width}
      height={height}
      loading="lazy"
    />
  );
}

export function HowToPlay() {
  return (
    <div className="howto">
      <p>
        同じ写真でも、見る人によって見え方はちがう。みんなのミカタをぶつけて、自分では出なかった「！」を見つけよう。
      </p>

      <section>
        <h3>はじめに</h3>
        {/* Discord では、同じ VC で開いた人が自動で同じ部屋に入るので、ルーム ID は使わない */}
        <p>
          {IN_DISCORD
            ? "同じボイスチャンネルでアクティビティを開いた人は、みんな同じ部屋に入るよ。最初に開いた人がホストだよ。"
            : "1 人が部屋を作って、ルーム ID か URL をみんなに送ろう。ほかの人は、URL を開くか、「ルームに参加」でルーム ID を入れるよ。"}
        </p>
      </section>

      <section>
        <h3>遊び方</h3>
        <ol className="howto-steps">
          <li>
            <strong>お題が出る</strong>
            <p>
              お題の出し方は、ホストが「{none}」「{random}」「{host}
              」から選ぶよ。「{none}」なら、好きな写真で OK。
            </p>
          </li>
          <li>
            <strong>写真を選んで、本人のコメントを書く</strong>
            <p>写真を 1 枚選んで、写真について、なんでも書いてみよう。</p>
            <HowToImage src={postImage} width={480} height={505} />
          </li>
          <li>
            <strong>ほかの人の写真にコメントする</strong>
            <p>
              ほかの人の写真を 1
              枚ずつ見て、どう見えたかを書こう。気になったところを押して、そこにコメントすることもできるよ。誰が撮ったかは、まだ秘密。
            </p>
            <HowToImage src={commentImage} width={480} height={391} />
          </li>
          <li>
            <strong>1 枚ずつ見せ合う</strong>
            <p>
              全員が書き終えるか、時間になったら、1
              枚ずつ見せ合うよ。まず撮った人と本人のコメントを発表して、そのあとみんなのコメントを
              1 つずつ開くよ。進めるのはホスト。
            </p>
          </li>
          <li>
            <strong>リアクションを送る</strong>
            <p>
              いいな、なるほど、と思ったら、リアクションを送ろう。押したマークが、みんなの画面にふわっと浮かぶよ。
            </p>
            {/* カジュアルだけ（CLAUDE.md の「判断の基準」の「！」） */}
            <p>
              「{MODE_INFO.casual.label}
              」では、「！」と思ったコメントの「！」を押そう。さいごに、「！」の多い順に並ぶよ。
            </p>
            <HowToImage src={reactionImage} width={480} height={474} />
          </li>
        </ol>
      </section>

      <section>
        <h3>さいごに</h3>
        <p>
          出てきたミカタを、まとめて見られるよ。ホストが「もう一度」か「ルームに戻る」を選んで、続けて遊べるよ。「もう一度」は、みんなが「準備OK」を押したらはじまるよ。
        </p>
      </section>

      <section>
        <h3>モード</h3>
        {/* 説明は待機画面と同じ文を使う */}
        <ul className="howto-modes">
          {MODES.map((m) => (
            <li key={m}>
              <strong>{MODE_INFO[m].label}</strong>
              <p>
                {/* 制限時間がないのはアイデアハックだけ（CLAUDE.md の「フェーズの進め方」） */}
                {m === "ideahack"
                  ? withPeriod(MODE_INFO[m].description) +
                    "時間の制限はないよ。"
                  : MODE_INFO[m].description}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
