import { useState } from "react";
import { Modal } from "./Modal";
import { PrivacyPolicy } from "./PrivacyPolicy";
import { TermsOfService } from "./TermsOfService";
import "./LegalDocs.css";

// 利用規約とプライバシーポリシーを、文の中のリンクから開くための部品（#171）。
// 作成・参加のポップアップの同意の文（LegalNotice）と、Discord の同意のポップアップ（ConsentDialog）で使う

export type LegalDoc = "terms" | "privacy";

/** 文の中のリンクから開いた利用規約・プライバシーポリシー。いま開いているものを持つ */
export function useLegalDocs() {
  const [doc, setDoc] = useState<LegalDoc | null>(null);
  const modals = (
    <>
      <Modal
        open={doc === "terms"}
        onClose={() => setDoc(null)}
        title="利用規約"
        size="large"
      >
        <TermsOfService />
      </Modal>
      <Modal
        open={doc === "privacy"}
        onClose={() => setDoc(null)}
        title="プライバシーポリシー"
        size="large"
      >
        <PrivacyPolicy />
      </Modal>
    </>
  );
  return { open: setDoc, modals };
}

type LinkProps = {
  onClick: () => void;
  children: string;
};

/**
 * 文の中に置く、ポップアップを開くリンク。ページを移らないので、見た目はリンクにして中身は button にする
 * （<p> の中に <dialog> は置けないので、ポップアップは useLegalDocs の modals を文の外に置く）
 */
export function LegalLink({ onClick, children }: LinkProps) {
  return (
    <button
      type="button"
      className="legal-link"
      aria-haspopup="dialog"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/**
 * 「ルームを作成」「ルームに参加」のボタンの上に出す、同意したものとみなす文。
 * action は「作成」か「参加」
 */
export function LegalNotice({ action }: { action: "作成" | "参加" }) {
  const legal = useLegalDocs();
  return (
    <>
      <p className="legal-notice">
        {action}すると、
        <LegalLink onClick={() => legal.open("terms")}>利用規約</LegalLink>
        および
        <LegalLink onClick={() => legal.open("privacy")}>
          プライバシーポリシー
        </LegalLink>
        に同意したものとみなします。
      </p>
      {legal.modals}
    </>
  );
}
