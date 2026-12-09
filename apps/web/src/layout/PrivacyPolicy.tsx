import {
  COMMENT_MAX_LENGTH,
  PLAYER_NAME_MAX_LENGTH,
  PROMPT_MAX_LENGTH,
  REASON_MAX_LENGTH,
} from "@repo/shared";

// プライバシーポリシーの本文。ヘルプ（HelpMenu）の「プライバシーポリシー」から、大きなポップアップで出す。
// 集める情報・見える人・消す時期を変えたら、ここも直す（ルートの CLAUDE.md の「作業のルール」）

/** 運営者の表記 */
const OPERATOR = "ひらがなのかたまり";
/** 問い合わせ先（公開リポジトリの Issue） */
const CONTACT_URL = "https://github.com/p2hacks2026/pre-09/issues";
/** Cloudflare のプライバシーポリシー */
const CLOUDFLARE_PRIVACY_URL = "https://www.cloudflare.com/privacypolicy/";
const ENACTED_ON = "2026年12月10日";
const UPDATED_ON = "2026年12月10日";

/** ほかのサイトへのリンク。新しいタブで開き、このアプリの情報を渡さない */
function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function PrivacyPolicy() {
  return (
    <div className="policy">
      <p>
        「ミカタ！」（以下「このアプリ」）は、{OPERATOR}
        （以下「私たち」）が運営しています。このアプリで扱う情報と、その扱い方を説明します。
      </p>

      <section>
        <h3>1. 集める情報</h3>
        <ul>
          <li>
            部屋に入るときに入れる名前（{PLAYER_NAME_MAX_LENGTH}{" "}
            文字まで）と、自動で割り当てるアバター
          </li>
          <li>
            投稿した写真と「本人のコメント」（{REASON_MAX_LENGTH} 文字まで）
          </li>
          <li>
            写真へのコメント（{COMMENT_MAX_LENGTH}{" "}
            文字まで）。写真の一部分へのコメントでは、虫眼鏡を置いた場所
          </li>
          <li>
            お題の出し方を「ホストが決める」にしたとき、ホストが書いたお題（
            {PROMPT_MAX_LENGTH} 文字まで）
          </li>
          <li>
            部屋に戻るための情報（参加者 ID
            と、本人だけが知る合言葉にあたるトークン）。お使いのブラウザに保存します
          </li>
          <li>
            アクセスの記録（IP
            アドレス、ブラウザの種類、アクセスした場所（URL）、日時など）
          </li>
        </ul>
        <p>次の情報は集めません。</p>
        <ul>
          <li>
            アカウントの登録はありません。メールアドレス・電話番号・本名などは聞きません。
          </li>
          <li>
            写真は、送る前にお使いの端末の中で縮め、撮影した場所などの情報（EXIF）を消してから送ります。
          </li>
          <li>
            リアクション（ハートなど）は保存しません。誰が押したかも、ほかの人には送りません。
          </li>
        </ul>
      </section>

      <section>
        <h3>2. 使い道</h3>
        <ul>
          <li>ゲームを進め、同じ部屋の参加者の画面に出すため</li>
          <li>不具合を調べたり、不正な使い方を防いだりするため</li>
        </ul>
        <p>
          これ以外には使いません。広告や AI
          の学習には使わず、売ったり、ほかの人に渡したりもしません。
        </p>
      </section>

      <section>
        <h3>3. 情報が見える人</h3>
        <ul>
          <li>
            <strong>同じ部屋の参加者</strong>
            ：名前とアバターは、部屋に入ったときから見えます。ホストが書いたお題は、ゲームが始まってから見えます。写真は、コメントの段階から見えます。撮った理由・誰が撮ったか・コメントは、「ひっくり返し」で開かれるまで、本人以外には送りません。
          </li>
          <li>
            <strong>部屋の外の人</strong>
            ：見えません。写真は、同じ部屋の参加者であることを確かめてから返します。写真やコメントを公開する機能はありません。
          </li>
          <li>
            <strong>運営者（私たち）</strong>
            ：サーバーに保存した情報は、技術的には見ることができます。ただし、不具合や不正な使い方を調べるときと、法令に基づいて対応するとき以外には見ません。
          </li>
        </ul>
        <p>
          同じ部屋の参加者は、画面を撮影（スクリーンショット）できます。見られて困る写真や文は出さないでください。
        </p>
      </section>

      <section>
        <h3>4. 保存する場所と期間</h3>
        <p>
          情報は、米国の Cloudflare, Inc.
          が提供するサービスを使って保存・配信しています。Cloudflare
          での情報の扱いは、
          <ExternalLink href={CLOUDFLARE_PRIVACY_URL}>
            Cloudflare のプライバシーポリシー
          </ExternalLink>
          をご覧ください。保存した情報は、次のときに自動で消します。
        </p>
        <ul>
          <li>
            ゲームが終わり、ホストが「ルームに戻る」か「もう一度」を選んだとき：写真・本人のコメント・みんなのコメントをすぐに消します。
          </li>
          <li>
            結果の画面になってから 1
            時間たったとき、または部屋の全員の接続が切れてから 30
            分たったとき：名前などを含め、部屋の情報をすべて消します。
          </li>
          <li>
            待機中に部屋から出たときや、ホストに部屋から外されたとき：その人の名前とアバターを消します。
          </li>
          <li>
            写真は、上のどれかで消えなかった場合でも、保存してから 1
            日たつと消える設定にしています。
          </li>
          <li>
            アクセスの記録は、Cloudflare のサービスの上に、最大 7 日間残ります。
          </li>
          <li>
            ブラウザに保存する参加者 ID とトークンは、部屋から出ると消します。
          </li>
        </ul>
      </section>

      <section>
        <h3>5. Cookie とアクセス解析</h3>
        <p>
          このアプリ自身は Cookie
          を使いません。広告やアクセス解析のツールも使っていません。フォントや画像は、すべてこのアプリのサーバーから配信しています。
        </p>
      </section>

      <section>
        <h3>6. 写真を出すときのお願い</h3>
        <ul>
          <li>
            ほかの人が写っている写真や、ほかの人の作品を写した写真は、その人の了解を得てから出してください。
          </li>
          <li>
            住所や名札など、知られたくない情報が写っていないか確かめてから出してください。
          </li>
        </ul>
      </section>

      <section>
        <h3>7. お問い合わせ</h3>
        <p>
          情報の扱いについてのご質問や、自動で消えるのを待たずに消してほしいときは、
          <ExternalLink href={CONTACT_URL}>GitHub の Issue</ExternalLink>
          からご連絡ください（GitHub のアカウントが必要です）。Issue
          は誰でも読めるので、名前や写真の内容など、個人を特定できることは書かないでください。消してほしいときは、ルーム
          ID と遊んだ日時を書いてください。
        </p>
      </section>

      <section>
        <h3>8. このポリシーの変更</h3>
        <p>
          このポリシーを変えたときは、このページでお知らせし、下の最終更新日を更新します。
        </p>
      </section>

      <p className="policy-meta">
        運営者：{OPERATOR}
        <br />
        制定日：{ENACTED_ON}
        <br />
        最終更新日：{UPDATED_ON}
      </p>
    </div>
  );
}
