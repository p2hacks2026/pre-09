// フォント: M PLUS Rounded 1c（OFL）。Fontsource で入れ、外部 CDN は使わない。
// 使う太さだけ読み込む（styles.css の font-weight と合わせる）
import "@fontsource/m-plus-rounded-1c/400.css";
import "@fontsource/m-plus-rounded-1c/700.css";
import "@fontsource/m-plus-rounded-1c/800.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

// Windows では Web フォントが画面の画素に合わせて描かれ、ギザギザに見える。
// styles.css で、Windows のときだけ画面をごくわずかに回して、なめらかに描かせる
const isWindows = /Windows/i.test(navigator.userAgent);
if (isWindows) {
  document.documentElement.dataset.platform = "windows";
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("#root が見つかりません");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
