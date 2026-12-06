import { initials } from "@/lib/client/user";

const colors = ["#1f3a5f", "#2b6777", "#8a4f7d", "#b45f06", "#38761d", "#7f6000", "#990000", "#3d5a80"];

export function Avatar({ name, email, size = 36 }: { name: string; email?: string; size?: number }) {
  let h = 0;
  for (const ch of email ?? name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: colors[h % colors.length], fontSize: size * 0.4 }}
    >
      {initials(name)}
    </span>
  );
}
