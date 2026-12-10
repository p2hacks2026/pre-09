/**
 * 貼り付け（paste イベント）で受け取ったデータから、画像のファイルを 1 つ取り出す。
 * スクリーンショットのコピー（image/png）も、エクスプローラーや Finder でコピーした画像ファイルも files に入る。
 * 画像がなければ null を返す。
 */
export function imageFileFromClipboard(data: DataTransfer | null): File | null {
  if (!data) return null;
  for (const file of Array.from(data.files)) {
    if (file.type.startsWith("image/")) return file;
  }
  return null;
}

/**
 * 文字を入力できる要素（input・textarea・contentEditable）かどうか。
 * そこでの貼り付けは文字として動かすので、画像の貼り付けとしては扱わない。
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable
  );
}
