import {
  CircleQuestionMark,
  FileText,
  MonitorSmartphone,
  QuestionMark,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { INITIAL_LEGAL_DOC, leaveLegalDocPath } from "../legalLinks";
import { isStandalone } from "../pwa";
import { HowToPlay } from "./HowToPlay";
import { InstallGuide } from "./InstallGuide";
import { Modal } from "./Modal";
import { PrivacyPolicy } from "./PrivacyPolicy";
import { TermsOfService } from "./TermsOfService";
import "./HelpMenu.css";

/**
 * 画面の右下の「？」ボタン（トップ画面だけに置く）。押すと、ボタンの上に吹き出しで「遊び方」「アプリとして追加」
 * 「利用規約」「プライバシーポリシー」「ライセンス」を出す。「アプリとして追加」は、追加したアプリで開いているときは出さない。
 * 開いている間は、吹き出しと「？」ボタン以外を暗くする。暗いところを押すか Esc キーで閉じる。
 * 「遊び方」「利用規約」「プライバシーポリシー」「ライセンス」を押すと、大きなポップアップで中身を出す
 */
export function HelpMenu() {
  const [open, setOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [licenseOpen, setLicenseOpen] = useState(false);
  // 利用規約・プライバシーポリシーの URL（/terms・/privacy）で開いたときは、はじめから開いておく
  const [termsOpen, setTermsOpen] = useState(INITIAL_LEGAL_DOC === "terms");
  const [privacyOpen, setPrivacyOpen] = useState(
    INITIAL_LEGAL_DOC === "privacy",
  );
  const [installOpen, setInstallOpen] = useState(false);
  // 追加したアプリで開いているかは、開いているあいだは変わらない
  const [standalone] = useState(isStandalone);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);

  // 閉じたら、フォーカスを「？」ボタンに戻す（吹き出しの中にあったフォーカスが行き場をなくさないように）
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    // 開いたら最初の項目にフォーカスを移し、キーボードでもすぐ選べるようにする
    firstItemRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // 上の close と同じ（effect の依存に関数を入れないよう、ここに直接書く）
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      {/* 幕と吹き出しは閉じても消さずに置いておき、CSS でふわっと出し入れする（閉じるときもフェードアウトさせるため） */}
      {/* 暗くする幕。押すと閉じる（キーボードでは Esc キーで閉じる） */}
      <div
        className={open ? "help-overlay open" : "help-overlay"}
        aria-hidden="true"
        onClick={close}
      />
      {/* 閉じている間は visibility: hidden にするので、フォーカスも読み上げも届かない */}
      <div id={menuId} className={open ? "help-bubble open" : "help-bubble"}>
        <button
          ref={firstItemRef}
          type="button"
          className="help-item"
          onClick={() => {
            // 先に吹き出しを閉じて「？」ボタンにフォーカスを戻す。ポップアップを閉じたとき、フォーカスがそこに戻る
            close();
            setHowToOpen(true);
          }}
        >
          <CircleQuestionMark className="help-item-icon" aria-hidden="true" />
          遊び方
        </button>
        {!standalone && (
          <button
            type="button"
            className="help-item"
            onClick={() => {
              // 「遊び方」と同じく、先に吹き出しを閉じる
              close();
              setInstallOpen(true);
            }}
          >
            <MonitorSmartphone className="help-item-icon" aria-hidden="true" />
            アプリとして追加
          </button>
        )}
        <button
          type="button"
          className="help-item"
          onClick={() => {
            // 「遊び方」と同じく、先に吹き出しを閉じる
            close();
            setTermsOpen(true);
          }}
        >
          <ScrollText className="help-item-icon" aria-hidden="true" />
          利用規約
        </button>
        <button
          type="button"
          className="help-item"
          onClick={() => {
            // 「遊び方」と同じく、先に吹き出しを閉じる
            close();
            setPrivacyOpen(true);
          }}
        >
          <ShieldCheck className="help-item-icon" aria-hidden="true" />
          プライバシーポリシー
        </button>
        <button
          type="button"
          className="help-item"
          onClick={() => {
            // 「プライバシーポリシー」と同じく、先に吹き出しを閉じる
            close();
            setLicenseOpen(true);
          }}
        >
          <FileText className="help-item-icon" aria-hidden="true" />
          ライセンス
        </button>
      </div>
      <button
        ref={buttonRef}
        type="button"
        className="help-button"
        aria-label="ヘルプ"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <QuestionMark className="help-button-icon" aria-hidden="true" />
      </button>
      <Modal
        open={howToOpen}
        onClose={() => setHowToOpen(false)}
        title="遊び方"
      >
        {/* 開くたびに 1 ページ目から見せるため、閉じているあいだは出さない */}
        {howToOpen && <HowToPlay />}
      </Modal>
      <Modal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        title="アプリとして追加"
      >
        <InstallGuide onDone={() => setInstallOpen(false)} />
      </Modal>
      <Modal
        open={termsOpen}
        onClose={() => {
          setTermsOpen(false);
          // URL で開いていたら、トップ画面の URL に戻す
          leaveLegalDocPath();
        }}
        title="利用規約"
        size="large"
      >
        <TermsOfService />
      </Modal>
      <Modal
        open={privacyOpen}
        onClose={() => {
          setPrivacyOpen(false);
          leaveLegalDocPath();
        }}
        title="プライバシーポリシー"
        size="large"
      >
        <PrivacyPolicy />
      </Modal>
      <Modal
        open={licenseOpen}
        onClose={() => setLicenseOpen(false)}
        title="ライセンス"
        size="large"
      >
        {/* 開いたときだけ読み込む */}
        {licenseOpen && <LicenseText />}
      </Modal>
    </>
  );
}

/** ヘッダーのヘルプのボタンで、いま開いているポップアップ */
type HeaderHelpPanel = "menu" | "howTo" | "terms" | "privacy" | "license";

/**
 * ヘッダーの右上に置くヘルプのボタン（アイコンと、その真下に「ヘルプ」。見た目は退出ボタンと同じ）。
 * Discord ではトップ画面を出さないので、右下の「？」の代わりに、待機画面のヘッダーの右上に置く。
 * 押すとポップアップで「遊び方」「利用規約」「プライバシーポリシー」「ライセンス」を選び、大きなポップアップで中身を出す
 */
export function HeaderHelpButton() {
  const [panel, setPanel] = useState<HeaderHelpPanel | null>(null);
  const close = () => setPanel(null);
  return (
    <>
      <button
        type="button"
        className="exit-button"
        aria-haspopup="dialog"
        onClick={() => setPanel("menu")}
      >
        <CircleQuestionMark size={22} aria-hidden="true" />
        <span>ヘルプ</span>
      </button>
      <Modal open={panel === "menu"} onClose={close} title="ヘルプ">
        <div className="menu-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => setPanel("howTo")}
          >
            <CircleQuestionMark size={18} aria-hidden="true" />
            遊び方
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setPanel("terms")}
          >
            <ScrollText size={18} aria-hidden="true" />
            利用規約
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setPanel("privacy")}
          >
            <ShieldCheck size={18} aria-hidden="true" />
            プライバシーポリシー
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setPanel("license")}
          >
            <FileText size={18} aria-hidden="true" />
            ライセンス
          </button>
        </div>
      </Modal>
      <Modal open={panel === "howTo"} onClose={close} title="遊び方">
        {/* 開くたびに 1 ページ目から見せるため、閉じているあいだは出さない */}
        {panel === "howTo" && <HowToPlay />}
      </Modal>
      <Modal
        open={panel === "terms"}
        onClose={close}
        title="利用規約"
        size="large"
      >
        <TermsOfService />
      </Modal>
      <Modal
        open={panel === "privacy"}
        onClose={close}
        title="プライバシーポリシー"
        size="large"
      >
        <PrivacyPolicy />
      </Modal>
      <Modal
        open={panel === "license"}
        onClose={close}
        title="ライセンス"
        size="large"
      >
        {panel === "license" && <LicenseText />}
      </Modal>
    </>
  );
}

/** ライセンスの全文の置き場所（apps/web/public から、そのまま配信している） */
const LICENSE_URL = "/third-party-licenses.txt";

/** ライセンスの全文。ファイルを読み込んで、そのまま出す */
function LicenseText() {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(LICENSE_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((t) => {
        if (active) setText(t);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (failed) {
    return (
      <p className="error" role="alert">
        ライセンスを読み込めませんでした。もう一度開いてください。
      </p>
    );
  }
  if (text === null) return <p className="hint">読み込んでいます…</p>;
  return <pre className="license-text">{text}</pre>;
}
