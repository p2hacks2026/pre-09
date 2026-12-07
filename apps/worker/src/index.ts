import { PhaseSchema } from "@repo/shared";
import { Hono } from "hono";

const app = new Hono<{ Bindings: Env }>();

// 動作確認用のエンドポイント。
app.get("/api/health", (c) => {
  return c.json({ status: "ok", phases: PhaseSchema.options });
});

export default app;
