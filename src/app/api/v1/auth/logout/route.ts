import { clearCookies, json } from "@/lib/server/auth";

export async function POST() {
  return json({ ok: true }, 200, clearCookies());
}
