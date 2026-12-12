"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, MessageSquareText, Paperclip, PencilLine, Send, XCircle, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";
import { FileUploader, completedUploads, uploadsSettled, type UploadItem } from "@/components/files/file-uploader";
import { FileIcon } from "@/components/files/file-icon";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatFileSize } from "@/lib/format";
import type { MessageWithFiles } from "@/lib/queries";
import { cn } from "@/lib/cn";
import { markMessagesRead, sendMessage } from "@/server/actions/requests";

const ADMIN_TEMPLATES = [
  "Ačiū, užklausą gavau – pradedu darbą.",
  "Nuoroda nepasiekiama. Ar galėtumėte įkelti failą tiesiogiai į užklausą?",
  "Ar galėtumėte patikslinti, nuo kurios vietos (MM:SS) reikia karpyti?",
  "Rezultatas įkeltas – perklausykite ir patvirtinkite arba parašykite, ką pakeisti.",
];

const KIND_META = {
  revision_request: { label: "Pakeitimų prašymas", icon: PencilLine, cls: "bg-warning-soft text-warning" },
  acceptance: { label: "Darbas patvirtintas", icon: CheckCircle2, cls: "bg-success-soft text-success" },
  cancellation: { label: "Užklausa atšaukta", icon: XCircle, cls: "bg-surface-3 text-muted" },
} as const;

/**
 * Užklausos susirašinėjimas: žinutės, priedai, naujų žinučių išskyrimas
 * ir realaus laiko atnaujinimas.
 */
export function MessageThread({
  requestId,
  userId,
  messages,
  audience,
  maxBytes,
  disabled,
  viewerName,
}: {
  requestId: string;
  userId: string;
  messages: MessageWithFiles[];
  audience: "teacher" | "admin";
  maxBytes: number;
  disabled?: boolean;
  viewerName?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [text, setText] = useState("");
  const [attachOpen, setAttachOpen] = useState(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Žinutės, kurios buvo neperskaitytos atidarant puslapį – išskiriamos.
  const [unreadIds] = useState(() => new Set(messages.filter((m) => !m.isOwn && !m.read_at && (audience === "teacher" || m.fromTeacher)).map((m) => m.id)));
  const firstUnread = messages.find((m) => unreadIds.has(m.id))?.id;

  useEffect(() => {
    if (unreadIds.size) void markMessagesRead(requestId);
  }, [requestId, unreadIds, messages.length]);

  // Realaus laiko atnaujinimai.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${requestId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `request_id=eq.${requestId}` }, (payload) => {
        const m = payload.new as { sender_id?: string };
        if (m.sender_id !== userId) {
          void markMessagesRead(requestId);
          router.refresh();
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId, userId, router]);

  const settled = uploadsSettled(items);
  const files = completedUploads(items);

  const send = async () => {
    if (!text.trim() && !files.length) return;
    if (!settled) return setError("Palaukite, kol bus įkelti failai.");
    setSending(true);
    setError(null);
    const res = await sendMessage(requestId, text, files);
    setSending(false);
    if (!res.ok) return setError(res.error);
    setText("");
    setItems([]);
    setUploaderKey((k) => k + 1);
    setAttachOpen(false);
    router.refresh();
    window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 300);
    toast.show({ tone: "success", title: "Žinutė išsiųsta" });
  };

  return (
    <section id="messages" aria-labelledby="messages-heading" className="rounded-[var(--radius-card)] border border-border bg-surface shadow-sm">
      <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="size-5 text-muted" aria-hidden />
          <h2 id="messages-heading" className="font-display text-[1.02rem] font-semibold tracking-[-0.01em]">
            Susirašinėjimas
          </h2>
          {unreadIds.size ? <span className="rounded-full bg-accent px-2 py-0.5 text-[0.7rem] font-semibold text-white">{unreadIds.size} nauj.</span> : null}
        </div>
        {firstUnread ? (
          <a href={`#m-${firstUnread}`} className="inline-flex items-center gap-1 text-sm font-medium text-accent">
            Į naujas <ChevronDown className="size-4" aria-hidden />
          </a>
        ) : null}
      </div>

      <div className="px-5 py-5 sm:px-6">
        {messages.length === 0 ? (
          <p className="rounded-xl bg-surface-2 px-4 py-6 text-center text-sm text-muted">
            {audience === "teacher" ? "Žinučių dar nėra. Jei turite klausimų ar papildomos informacijos – parašykite." : "Žinučių dar nėra. Parašykite mokytojui, jei reikia patikslinimo."}
          </p>
        ) : (
          <ol className="space-y-4" aria-label="Žinutės">
            {messages.map((m) => {
              const kind = m.kind !== "message" ? KIND_META[m.kind as keyof typeof KIND_META] : null;
              const isNew = unreadIds.has(m.id);
              return (
                <li key={m.id} id={`m-${m.id}`} className={cn("flex scroll-mt-24 gap-3", m.isOwn && "flex-row-reverse")}>
                  {firstUnread === m.id ? <span className="sr-only">Naujos žinutės</span> : null}
                  <Avatar name={m.isOwn ? (viewerName ?? m.senderName) : m.senderName} size="sm" className="mt-1" />
                  <div className={cn("max-w-[85%] min-w-0 sm:max-w-[75%]", m.isOwn && "items-end text-right")}>
                    <div className={cn("mb-1 flex items-center gap-2 text-xs text-muted", m.isOwn && "justify-end")}>
                      <span className="font-semibold text-ink-2">{m.senderName}</span>
                      <time dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
                      {isNew ? <span className="rounded bg-accent px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wide text-white uppercase">Nauja</span> : null}
                    </div>
                    <div
                      className={cn(
                        "inline-block rounded-2xl px-4 py-2.5 text-left text-[0.93rem] leading-relaxed break-words whitespace-pre-line",
                        m.isOwn ? "rounded-tr-md bg-accent text-white" : "rounded-tl-md border border-border bg-surface-2 text-ink",
                        isNew && !m.isOwn && "ring-2 ring-accent/30",
                      )}
                    >
                      {kind ? (
                        <span className={cn("mb-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold", kind.cls)}>
                          <kind.icon className="size-3.5" aria-hidden />
                          {kind.label}
                        </span>
                      ) : null}
                      {kind ? <br /> : null}
                      {m.message}
                    </div>
                    {m.files.length ? (
                      <ul className={cn("mt-2 space-y-1.5", m.isOwn && "flex flex-col items-end")}>
                        {m.files.map((f) => (
                          <li key={f.id}>
                            <a href={`/api/files/request/${f.id}?download=1`} className="inline-flex max-w-full items-center gap-2.5 rounded-xl border border-border bg-surface px-2.5 py-2 text-left shadow-xs hover:border-border-strong">
                              <FileIcon mime={f.file_type} className="size-8 [&_svg]:size-4" />
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-ink">{f.file_name}</span>
                                <span className="block text-xs text-muted">{formatFileSize(f.file_size)}</span>
                              </span>
                              <Download className="size-4 shrink-0 text-muted" aria-hidden />
                              <span className="sr-only">Atsisiųsti</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      {disabled ? (
        <p className="border-t border-border px-5 py-4 text-sm text-muted sm:px-6">Užklausa atšaukta – susirašinėjimas uždarytas.</p>
      ) : (
        <div className="border-t border-border bg-surface-2 px-4 py-4 sm:px-6">
          {audience === "admin" ? (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {ADMIN_TEMPLATES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setText((prev) => (prev ? `${prev}\n${t}` : t));
                    textareaRef.current?.focus();
                  }}
                  className="shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 hover:border-border-strong hover:text-ink"
                  title="Įterpti šabloną"
                >
                  {t.length > 42 ? `${t.slice(0, 40)}…` : t}
                </button>
              ))}
            </div>
          ) : null}
          <label htmlFor={`msg-${requestId}`} className="sr-only">
            Žinutė
          </label>
          <textarea
            ref={textareaRef}
            id={`msg-${requestId}`}
            rows={3}
            value={text}
            maxLength={5000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void send();
              }
            }}
            placeholder={audience === "teacher" ? "Parašykite administratoriui…" : "Parašykite mokytojui…"}
            className="w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[0.95rem] shadow-xs placeholder:text-subtle focus:border-accent focus:ring-4 focus:ring-[var(--accent-ring)] focus:outline-none"
          />
          {attachOpen ? (
            <div className="mt-3">
              <FileUploader key={uploaderKey} bucket="request-files" folder={userId} maxBytes={maxBytes} onChange={setItems} compact maxFiles={10} label="Pridėkite failų" />
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              {error}
            </p>
          ) : null}
          <div className="mt-3 flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={() => setAttachOpen((o) => !o)} aria-expanded={attachOpen}>
              <Paperclip className="size-4" aria-hidden />
              {attachOpen ? "Slėpti priedus" : "Pridėti failą"}
            </Button>
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-subtle sm:inline">Ctrl + Enter – išsiųsti</span>
              <Button onClick={send} loading={sending} disabled={(!text.trim() && !files.length) || !settled}>
                {!sending ? <Send className="size-4" aria-hidden /> : null}
                Siųsti
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
