import { type Phase, PhaseSchema } from "@repo/shared";
import { useState } from "react";
import { PhotoPicker } from "./photo/PhotoPicker";
import { hasJpegMetadata, type ProcessedPhoto } from "./photo/processPhoto";

// 仮の画面。packages/shared を import できるかを確かめるためのもの。
// 画面の土台は Issue #22 で作る。
export function App() {
  const phase: Phase = PhaseSchema.parse("lobby");
  return (
    <>
      <p>phase: {phase}</p>
      {/* 開発用の画面は、開発サーバー（pnpm dev:web など）でだけ出す。デプロイした画面には出さない */}
      {import.meta.env.DEV && <PhotoDebug />}
    </>
  );
}

type Info = {
  original: {
    name: string;
    type: string;
    size: number;
    metadata: boolean | null;
  };
  processed: {
    width: number;
    height: number;
    size: number;
    metadata: boolean | null;
  };
};

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
const metadataLabel = (v: boolean | null) =>
  v === null ? "JPEG ではないので調べていない" : v ? "あり" : "なし";

// 写真の選択・切り抜き・縮小を試すための開発用の画面（Issue #23）。
// 投稿画面ができたら（Issue #22）、PhotoPicker をそちらに移してこれは消す。
function PhotoDebug() {
  const [info, setInfo] = useState<Info | null>(null);

  const handleChange = async (photo: ProcessedPhoto, original: File) => {
    setInfo({
      original: {
        name: original.name,
        type: original.type,
        size: original.size,
        metadata: await hasJpegMetadata(original),
      },
      processed: {
        width: photo.width,
        height: photo.height,
        size: photo.blob.size,
        metadata: await hasJpegMetadata(photo.blob),
      },
    });
  };

  return (
    <section style={{ maxWidth: 640, margin: "0 auto", padding: 16 }}>
      <h2 style={{ fontSize: 16 }}>写真の処理（開発用）</h2>
      <PhotoPicker onChange={handleChange} />
      {info && (
        <dl style={{ fontSize: 13 }}>
          <dt>元の写真</dt>
          <dd>
            {info.original.name}（{info.original.type || "形式不明"}、
            {kb(info.original.size)}）
            <br />
            EXIF・XMP（位置情報が入る場所）:{" "}
            {metadataLabel(info.original.metadata)}
          </dd>
          <dt>処理後</dt>
          <dd>
            {info.processed.width} × {info.processed.height}、
            {kb(info.processed.size)}
            <br />
            EXIF・XMP（位置情報が入る場所）:{" "}
            {metadataLabel(info.processed.metadata)}
          </dd>
        </dl>
      )}
    </section>
  );
}
