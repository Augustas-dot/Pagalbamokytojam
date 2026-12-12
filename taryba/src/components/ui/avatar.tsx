import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

const palette = ["#2f4fb5", "#b4532a", "#2f7a55", "#7a4bb0", "#a33b62", "#1f7a8c", "#6b6b1f"];

export function Avatar({ person, size = "md", className }: { person: { id?: string; first_name: string; last_name: string }; size?: "sm" | "md" | "lg"; className?: string }) {
  const key = person.id ?? person.first_name + person.last_name;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const color = palette[h % palette.length];
  const sz = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-12 text-base" }[size];
  return (
    <span className={cn("inline-grid shrink-0 place-items-center rounded-full font-semibold text-white", sz, className)} style={{ backgroundColor: color }} aria-hidden>
      {initials(person)}
    </span>
  );
}
