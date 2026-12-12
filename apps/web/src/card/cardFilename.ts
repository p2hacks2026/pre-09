/**
 * 保存するファイルの名前（例: mikata-20261211-1430-1.jpg）。番号がなければ全部まとめた画像。
 * 日付だけだと、同じ日のほかのゲームの画像と名前が重なり、「(1)」が付いて見分けにくいので、保存した時刻（時・分）も入れる
 */
export function cardFilename(date: Date, index?: number): string {
  const two = (n: number) => String(n).padStart(2, "0");
  const ymd = `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}`;
  const hm = `${two(date.getHours())}${two(date.getMinutes())}`;
  return index === undefined
    ? `mikata-${ymd}-${hm}.jpg`
    : `mikata-${ymd}-${hm}-${index}.jpg`;
}
