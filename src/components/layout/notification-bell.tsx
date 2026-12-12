"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";

/**
 * Pranešimų varpelis: rodo neperskaitytų pranešimų skaičių ir realiu laiku
 * (Supabase Realtime) praneša apie naujus.
 */
export function NotificationBell({ userId, href, initialCount }: { userId: string; href: string; initialCount: number }) {
  const [count, setCount] = useState(initialCount);
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false)
      .then(({ count: c }) => {
        if (!cancelled && typeof c === "number") setCount(c);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, userId]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          const n = payload.new as { title?: string; content?: string };
          setCount((c) => c + 1);
          toast.show({ tone: "info", title: n.title ?? "Naujas pranešimas", description: n.content });
          router.refresh();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, toast, router]);

  return (
    <Link
      href={href}
      className="relative inline-flex size-10 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink"
      aria-label={count > 0 ? `Pranešimai, ${count} neperskaityti` : "Pranešimai"}
    >
      <Bell className="size-5" aria-hidden />
      {count > 0 ? (
        <span className={cn("absolute top-1 right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-surface bg-danger px-1 text-[0.62rem] leading-none font-bold text-white")} aria-hidden>
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </Link>
  );
}
