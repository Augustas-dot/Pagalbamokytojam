"use client";

import { useState } from "react";
import { ExternalLink, Link2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, describedBy } from "@/components/ui/field";
import { linkSchema } from "@/lib/requests/schemas";
import type { LinkDraft } from "./types";

/** Išorinių nuorodų (Google Drive, OneDrive ir pan.) pridėjimas. */
export function LinksEditor({ links, onChange, max = 20 }: { links: LinkDraft[]; onChange: (links: LinkDraft[]) => void; max?: number }) {
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const parsed = linkSchema.safeParse({ url, label });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Neteisinga nuoroda");
      return;
    }
    if (links.some((l) => l.url === parsed.data.url)) {
      setError("Ši nuoroda jau pridėta");
      return;
    }
    onChange([...links, { id: crypto.randomUUID(), url: parsed.data.url, label: parsed.data.label }]);
    setUrl("");
    setLabel("");
    setError(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-end">
        <Field id="link_url" label="Nuoroda" error={error ?? undefined}>
          <Input
            id="link_url"
            type="url"
            inputMode="url"
            placeholder="https://drive.google.com/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            {...describedBy("link_url", error ?? undefined)}
          />
        </Field>
        <Field id="link_label" label="Aprašymas" optional>
          <Input
            id="link_label"
            placeholder="Pvz., Daina nr. 2"
            value={label}
            maxLength={200}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
        </Field>
        <Button variant="secondary" onClick={add} disabled={!url.trim() || links.length >= max} className="sm:mb-0">
          <Plus className="size-4" aria-hidden />
          Pridėti
        </Button>
      </div>

      {links.length ? (
        <ul className="space-y-2" aria-label="Pridėtos nuorodos">
          {links.map((l) => (
            <li key={l.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 shadow-xs">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-3 text-ink-2" aria-hidden>
                <Link2 className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                {l.label ? <p className="truncate text-sm font-medium text-ink">{l.label}</p> : null}
                <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 truncate text-sm text-accent hover:underline">
                  <span className="truncate">{l.url}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                </a>
              </div>
              <button type="button" onClick={() => onChange(links.filter((x) => x.id !== l.id))} className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-3 hover:text-danger" aria-label={`Pašalinti nuorodą ${l.label || l.url}`}>
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="text-[0.8rem] leading-relaxed text-muted">
        Platforma pati neatsisiunčia turinio iš nuorodų – jas peržiūrės administratorius. Įsitikinkite, kad nuoroda pasiekiama (pvz., „Google Drive“ pasirinkite „Bet kas, turintis nuorodą“). Jei turinys bus nepasiekiamas, administratorius paprašys įkelti failą tiesiogiai.
      </p>
    </div>
  );
}
