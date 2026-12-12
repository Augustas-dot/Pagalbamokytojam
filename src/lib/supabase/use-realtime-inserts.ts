"use client";

import { useEffect, useRef } from "react";
import { createClient } from "./client";

/**
 * Prenumeruoja naujus lentelės įrašus per Supabase Realtime.
 *
 * Svarbu: prieš jungiantis prie kanalo palaukiama prisijungimo sesijos ir
 * realaus laiko jungčiai perduodamas naudotojo žetonas. Kitaip kanalas
 * prisijungia kaip anoniminis naudotojas ir RLS (teisingai) jį atmeta.
 */
export function useRealtimeInserts<T>(
  channelName: string,
  table: "notifications" | "messages",
  filter: string,
  onInsert: (row: T) => void,
) {
  const callback = useRef(onInsert);
  useEffect(() => {
    callback.current = onInsert;
  }, [onInsert]);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    void (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (cancelled || !token) return;
      await supabase.realtime.setAuth(token);
      if (cancelled) return;
      channel = supabase
        .channel(channelName)
        .on("postgres_changes", { event: "INSERT", schema: "public", table, filter }, (payload) => callback.current(payload.new as T))
        .subscribe();
    })();

    // Atnaujintas žetonas perduodamas ir realaus laiko jungčiai.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED" && session?.access_token) void supabase.realtime.setAuth(session.access_token);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
    };
  }, [channelName, table, filter]);
}
