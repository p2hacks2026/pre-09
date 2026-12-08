import type { HeicWorkerRequest, HeicWorkerResponse } from "./heicWorker";
import { HEIC_CONVERT_QUALITY } from "./photoConfig";

// ftyp ボックスのブランド。HEVC で圧縮した HEIF（= HEIC）を表すもの
const HEIC_BRANDS = [
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
];
// HEIF 全般を表すもの。AVIF でも使われるので、AVIF のブランドがあるときは HEIC にしない
const HEIF_BRANDS = ["mif1", "msf1"];
const AVIF_BRANDS = ["avif", "avis"];

const HEIC_EXTENSION = /\.(heic|heif|hif)$/i;
const HEIC_MIME_TYPES = [
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
];

/**
 * ファイル先頭の ftyp ボックスから、ブランド（メジャーブランドと互換ブランド）を読む。
 * ftyp で始まらないファイル（JPEG や PNG など）なら null を返す。
 */
async function readFtypBrands(file: File): Promise<string[] | null> {
  const bytes = new Uint8Array(await file.slice(0, 256).arrayBuffer());
  const text = (start: number) =>
    String.fromCharCode(...bytes.subarray(start, start + 4));
  if (bytes.length < 16 || text(4) !== "ftyp") return null;

  const view = new DataView(bytes.buffer);
  const boxSize = Math.min(view.getUint32(0), bytes.length);
  // 8〜11 バイト目がメジャーブランド、12〜15 バイト目がバージョン、16 バイト目から互換ブランドが並ぶ
  const brands = [text(8)];
  for (let i = 16; i + 4 <= boxSize; i += 4) brands.push(text(i));
  return brands;
}

/**
 * HEIC/HEIF かどうかを、ファイル先頭の ftyp と拡張子・MIME タイプで判定する。
 * - ftyp が読めたら、ftyp のブランドで決める（名前だけ .heic の JPEG などを HEIC にしないため）
 * - ファイルを読めなかったときだけ、拡張子・MIME タイプで決める
 */
export async function isHeicFile(file: File): Promise<boolean> {
  let brands: string[] | null;
  try {
    brands = await readFtypBrands(file);
  } catch {
    return (
      HEIC_EXTENSION.test(file.name) || HEIC_MIME_TYPES.includes(file.type)
    );
  }
  if (!brands) return false;
  if (brands.some((b) => AVIF_BRANDS.includes(b))) return false;
  return brands.some((b) => HEIC_BRANDS.includes(b) || HEIF_BRANDS.includes(b));
}

/** Worker で HEIC をデコードする。Worker は 1 回ごとに作り、終わったら止めてメモリを解放する */
function decodeInWorker(buffer: ArrayBuffer): Promise<ImageData> {
  const worker = new Worker(new URL("./heicWorker.ts", import.meta.url), {
    type: "module",
  });
  return new Promise<ImageData>((resolve, reject) => {
    worker.onmessage = (e: MessageEvent<HeicWorkerResponse>) => {
      if (e.data.ok) resolve(e.data.imageData);
      else reject(new Error(e.data.error));
    };
    // Worker のファイルを読み込めなかったとき（CSP で止められたときなど）もここに来る
    worker.onerror = (e) => {
      e.preventDefault();
      reject(new Error(e.message || "HEIC の変換用 Worker が動きませんでした"));
    };
    const request: HeicWorkerRequest = { buffer };
    worker.postMessage(request, [buffer]);
  }).finally(() => worker.terminate());
}

/** HEIC/HEIF のファイルを JPEG のファイルに変換する。変換できなければ例外を投げる */
export async function convertHeicToJpeg(file: File): Promise<File> {
  const imageData = await decodeInWorker(await file.arrayBuffer());

  const canvas = document.createElement("canvas");
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas が使えません");
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) =>
        b ? resolve(b) : reject(new Error("JPEG に変換できませんでした")),
      "image/jpeg",
      HEIC_CONVERT_QUALITY,
    );
  });
  const name = HEIC_EXTENSION.test(file.name)
    ? file.name.replace(HEIC_EXTENSION, ".jpg")
    : `${file.name}.jpg`;
  return new File([blob], name, { type: "image/jpeg" });
}
