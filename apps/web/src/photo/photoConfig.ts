// 写真の縮小・再エンコードの設定。
// 仮の値: 写真のサイズ上限は CLAUDE.md で未決。決まったらここを直す。

/** 縮小後の長い辺の最大ピクセル数（仮） */
export const PHOTO_MAX_LONG_SIDE = 1600;

/** 再エンコードするファイル形式（仮）。Safari は canvas から WebP を作れないので JPEG にしている */
export const PHOTO_MIME_TYPE = "image/jpeg";

/** JPEG の画質（0〜1、仮） */
export const PHOTO_QUALITY = 0.85;

/** 切り抜き枠の最小の大きさ（画面上のピクセル数） */
export const CROP_MIN_SIZE = 48;
