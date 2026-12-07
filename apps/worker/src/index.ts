import { PhaseSchema } from "@repo/shared";

// 仮の Worker。packages/shared を import できるかを確かめるためのもの。
// Wrangler と Hono での起動は Issue #12 で作る。
export default {
  async fetch(): Promise<Response> {
    const phase = PhaseSchema.parse("lobby");
    return Response.json({ phase });
  },
};
