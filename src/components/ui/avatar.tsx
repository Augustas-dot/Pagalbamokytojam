import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

const palette = ["bg-[#e8eefc] text-[#2d5bd8]", "bg-[#e9f5ef] text-[#1d7a52]", "bg-[#efecfa] text-[#5b48b5]", "bg-[#fdf3e2] text-[#9a5b06]", "bg-[#e8f1fa] text-[#23629e]", "bg-[#fcebed] text-[#b42335]"];

export function Avatar({ name, className, size = "md" }: { name: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "sm" ? "size-7 text-[0.7rem]" : size === "lg" ? "size-12 text-base" : "size-9 text-xs",
        palette[hash % palette.length],
        className,
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}
