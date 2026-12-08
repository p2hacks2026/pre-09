import { Camera } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PercentCrop } from "react-image-crop";
import { CropDialog } from "./CropDialog";
import { convertHeicToJpeg, isHeicFile } from "./heic";
import { loadImage, type ProcessedPhoto, processPhoto } from "./processPhoto";
import "./photo.css";

type Source = { file: File; image: HTMLImageElement; url: string };

/** 決定した写真。元の写真と、そのときの切り抜き範囲も持っておき、切り抜き直せるようにする */
type Current = {
  source: Source;
  crop: PercentCrop | null;
  photo: ProcessedPhoto;
};

/** 切り抜き画面に出している写真 */
type Pending = { source: Source; crop: PercentCrop | null };

type Props = {
  /** 写真を処理し終えたとき。original は選んだ元のファイル */
  onChange: (photo: ProcessedPhoto, original: File) => void;
};

/**
 * 写真を 1 枚選び、切り抜いて、縮小しながら EXIF を消す。処理した写真をプレビューする。
 * サーバーへのアップロードはしない（別の Issue）。
 */
export function PhotoPicker({ onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  /** HEIC を JPEG に変換している間（数秒かかる） */
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState("");

  // 使わなくなった object URL を解放する。
  // current と pending が同じ写真を指すことがあるので、どちらからも使われなくなった URL だけを解放する
  const inUse = [current?.source.url, current?.photo.url, pending?.source.url];
  const prevUrlsRef = useRef<string[]>([]);
  useEffect(() => {
    for (const url of prevUrlsRef.current) {
      if (!inUse.includes(url)) URL.revokeObjectURL(url);
    }
    prevUrlsRef.current = inUse.filter((u) => u !== undefined);
  });
  useEffect(
    () => () => {
      for (const url of prevUrlsRef.current) URL.revokeObjectURL(url);
    },
    [],
  );

  const openFilePicker = () => inputRef.current?.click();

  const handleFile = async (file: File) => {
    setError("");
    try {
      const { image, url } = await loadImage(file);
      setPending({ source: { file, image, url }, crop: null });
      return;
    } catch {
      // ブラウザが読めない形式。HEIC/HEIF なら JPEG に変換して読み直す（下へ）
    }

    if (!(await isHeicFile(file))) {
      setError("この写真は読み込めませんでした。別の写真を選んでください。");
      return;
    }
    // Safari などは HEIC をそのまま読めるので、ここに来るのは主に PC の Chrome など
    setConverting(true);
    try {
      const jpeg = await convertHeicToJpeg(file);
      const { image, url } = await loadImage(jpeg);
      // file は onChange で「選んだ元のファイル」として渡すので、変換前の HEIC のままにする
      setPending({ source: { file, image, url }, crop: null });
    } catch {
      setError(
        "この写真（HEIC）は変換できませんでした。JPEG か PNG に変えてから選んでください。",
      );
    } finally {
      setConverting(false);
    }
  };

  const handleConfirm = async (crop: PercentCrop | null) => {
    if (!pending) return;
    setBusy(true);
    // 前に失敗したときのエラーが、やり直して成功したあとも残らないように消しておく
    setError("");
    try {
      const photo = await processPhoto(pending.source.image, crop);
      setCurrent({ source: pending.source, crop, photo });
      setPending(null);
      onChange(photo, pending.source.file);
    } catch {
      setError("写真を処理できませんでした。もう一度試してください。");
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => setPending(null);

  return (
    <div className="photo-picker">
      {/* accept="image/*" だと、スマホでは撮影かアルバムからの選択を選べる。capture を付けると撮影だけになるので付けない */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void handleFile(file);
        }}
      />

      {current ? (
        <>
          <div className="photo-frame">
            <img
              src={current.photo.url}
              alt="投稿する写真"
              className="photo-image"
            />
          </div>
          <div className="photo-actions">
            <button
              type="button"
              className="btn ghost small"
              onClick={openFilePicker}
              disabled={converting}
            >
              {converting ? "変換中…" : "選び直す"}
            </button>
            <button
              type="button"
              className="btn ghost small"
              disabled={converting}
              onClick={() =>
                setPending({ source: current.source, crop: current.crop })
              }
            >
              切り抜き直す
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="photo-drop"
          onClick={openFilePicker}
          disabled={converting}
        >
          <Camera size={28} aria-hidden="true" />
          <span>{converting ? "写真を変換中…" : "写真を撮る / 選ぶ"}</span>
          <span className="photo-hint">1 人 1 枚</span>
        </button>
      )}

      {error && (
        <p className="photo-error" role="alert">
          {error}
        </p>
      )}

      {pending && (
        <CropDialog
          src={pending.source.url}
          initialCrop={pending.crop}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          busy={busy}
        />
      )}
    </div>
  );
}
