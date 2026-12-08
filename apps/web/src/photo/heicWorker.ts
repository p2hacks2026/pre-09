// HEIC/HEIF をデコードする Web Worker。heic.ts から new Worker(new URL(...)) で読み込む。
// Vite がビルド時に別の js ファイルにして、アプリと同じオリジンから配信する。
// blob: URL の Worker や eval を使わないので、Discord Activity の CSP でも動かせる見込み。
//
// libheif-js の純 JS 版（WebAssembly を使わない版）を使う。WebAssembly 版は CSP で
// wasm-unsafe-eval が要る可能性があるので使わない。
import libheifFactory from "libheif-js/libheif/libheif.js";

/** heic.ts から送るメッセージ */
export type HeicWorkerRequest = { buffer: ArrayBuffer };

/** heic.ts に返すメッセージ */
export type HeicWorkerResponse =
  | { ok: true; imageData: ImageData }
  | { ok: false; error: string };

// libheif-js の .d.ts には、JS で足されている HeifDecoder / HeifImage の型がないので、使う分だけ書く
type HeifImage = {
  get_width(): number;
  get_height(): number;
  is_primary(): boolean;
  display(
    imageData: ImageData,
    callback: (result: ImageData | null) => void,
  ): void;
  free(): void;
};
type Libheif = {
  HeifDecoder: new () => {
    decoder: unknown;
    decode(buffer: ArrayBuffer): HeifImage[];
  };
  heif_context_free(context: unknown): void;
};

// 純 JS 版は、呼ぶとすぐに使える状態のモジュールを返す
const libheif = libheifFactory() as unknown as Libheif;

async function decode(buffer: ArrayBuffer): Promise<ImageData> {
  const decoder = new libheif.HeifDecoder();
  let images: HeifImage[] = [];
  try {
    images = decoder.decode(buffer);
    // 複数の画像が入っているときは、主画像（なければ最初の画像）を使う
    const image = images.find((img) => img.is_primary()) ?? images[0];
    if (!image) throw new Error("HEIF の画像が見つかりません");

    const width = image.get_width();
    const height = image.get_height();
    const imageData = new ImageData(width, height);
    return await new Promise<ImageData>((resolve, reject) => {
      image.display(imageData, (result) =>
        result
          ? resolve(result)
          : reject(new Error("HEIF をデコードできません")),
      );
    });
  } finally {
    for (const image of images) image.free();
    if (decoder.decoder) libheif.heif_context_free(decoder.decoder);
  }
}

// lib に WebWorker を入れていないので、self は Window の型になる。
// postMessage(message, { transfer }) の形は Worker でも同じように使える
self.onmessage = async (e: MessageEvent<HeicWorkerRequest>) => {
  let response: HeicWorkerResponse;
  try {
    response = { ok: true, imageData: await decode(e.data.buffer) };
  } catch (err) {
    response = { ok: false, error: String(err) };
  }
  const transfer = response.ok ? [response.imageData.data.buffer] : [];
  self.postMessage(response, { transfer });
};
