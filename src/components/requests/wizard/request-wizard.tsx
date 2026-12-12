"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarClock, Check, CheckCircle2, Link2, Paperclip, RotateCcw, Send } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import { FileUploader, completedUploads, uploadsSettled, type UploadItem } from "@/components/files/file-uploader";
import { FileIcon } from "@/components/files/file-icon";
import { CategoryIcon } from "@/components/requests/category-icon";
import { SummarySections } from "@/components/requests/summary-sections";
import { CATEGORY_META, CATEGORY_ORDER } from "@/lib/requests/categories";
import { describeFormData } from "@/lib/requests/describe";
import { flattenIssues, requestInputSchema } from "@/lib/requests/schemas";
import { formatFileSize, formatPlainDateLong } from "@/lib/format";
import type { Json } from "@/lib/supabase/database.types";
import type { RequestCategory } from "@/lib/types";
import { cn } from "@/lib/cn";
import { createRequest } from "@/server/actions/requests";
import { discardUpload } from "@/server/actions/uploads";
import { MusicFields } from "./music-fields";
import { EventFields } from "./event-fields";
import { ComputerFields, DocumentsFields, OtherFields, SoftwareFields } from "./tech-fields";
import { LinksEditor } from "./links-editor";
import { Section } from "./common-fields";
import { emptyDraft, type CommonDraft, type DetailsDrafts, type ErrorMap, type WizardDraft } from "./types";

const STEPS = ["Pagalbos tipas", "Informacija", "Failai ir nuorodos", "Peržiūra"] as const;

const FILE_HINTS: Record<RequestCategory, { title: string; description: string }> = {
  music: { title: "Muzikos failai", description: "Įkelkite originalius muzikos failus. Jei jungiate kelias dainas – sudėliokite jas reikiama tvarka." },
  event: { title: "Renginio medžiaga", description: "Renginio scenarijus, muzikos sąrašas ar kiti dokumentai. Pageidaujamų dainų nuorodas pridėkite žemiau." },
  computer: { title: "Ekrano nuotraukos ir nuotraukos", description: "Klaidos pranešimo ekrano kopija ar įrenginio nuotrauka labai padeda greičiau išspręsti problemą." },
  software: { title: "Failai", description: "Failas, su kuriuo reikia pagalbos, arba ekrano nuotraukos." },
  documents: { title: "Pradiniai dokumentai ir pavyzdžiai", description: "Įkelkite dokumentą, kurį reikia sutvarkyti, ir pavyzdžius, kaip turėtų atrodyti rezultatas." },
  other: { title: "Failai", description: "Jei turite susijusių failų – pridėkite juos." },
};

function storageKey(userId: string) {
  return `pagalba:request-draft:${userId}`;
}

/** Paruošia duomenis validacijai ir siuntimui serveriui. */
function buildInput(draft: WizardDraft) {
  if (!draft.category) return null;
  return {
    category: draft.category,
    title: draft.common.title,
    description: draft.common.description,
    due_date: draft.category === "event" ? "" : draft.common.due_date,
    urgent: draft.common.urgent,
    details: draft.details[draft.category],
    files: completedUploads(draft.files),
    links: draft.links.map((l) => ({ url: l.url, label: l.label })),
  };
}

export function RequestWizard({ userId, maxBytes, initialCategory }: { userId: string; maxBytes: number; initialCategory: RequestCategory | null }) {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<WizardDraft>(() => emptyDraft(initialCategory));
  const [loaded, setLoaded] = useState(false);
  const [restored, setRestored] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [errors, setErrors] = useState<ErrorMap>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ id: string; requestNumber: string } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Atkuriame neužbaigtą juodraštį. localStorage pasiekiamas tik naršyklėje,
  // todėl skaitome jį po pirmo atvaizdavimo (kitaip – hidratacijos neatitikimas).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(userId));
      if (raw) {
        const saved = JSON.parse(raw) as WizardDraft;
        if (saved?.version === 1 && saved.category && (!initialCategory || initialCategory === saved.category)) {
          const base = emptyDraft(saved.category);
          setDraft({
            ...base,
            ...saved,
            details: { ...base.details, ...saved.details },
            files: (saved.files ?? []).map((f) => (f.status === "done" && f.path ? f : { ...f, status: "interrupted" as const, progress: 0 })),
          });
          setUploaderKey((k) => k + 1);
          setRestored(true);
        }
      }
    } catch {
      localStorage.removeItem(storageKey(userId));
    }
    setLoaded(true);
  }, [userId, initialCategory]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Automatinis išsaugojimas.
  useEffect(() => {
    if (!loaded || success) return;
    const t = window.setTimeout(() => {
      if (!draft.category) return;
      localStorage.setItem(storageKey(userId), JSON.stringify({ ...draft, savedAt: new Date().toISOString() }));
    }, 400);
    return () => window.clearTimeout(t);
  }, [draft, loaded, success, userId]);

  const uploading = !uploadsSettled(draft.files);

  // Įspėjimas uždarant puslapį, kol keliami failai.
  useEffect(() => {
    if (!uploading) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [uploading]);

  const goTo = useCallback((step: number) => {
    setDraft((d) => ({ ...d, step }));
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => headingRef.current?.focus({ preventScroll: true }), 50);
  }, []);

  const setCommon = useCallback((patch: Partial<CommonDraft>) => setDraft((d) => ({ ...d, common: { ...d.common, ...patch } })), []);
  const setDetails = useCallback(<K extends RequestCategory>(category: K, value: DetailsDrafts[K]) => setDraft((d) => ({ ...d, details: { ...d.details, [category]: value } })), []);
  const onFilesChange = useCallback((files: UploadItem[]) => setDraft((d) => ({ ...d, files })), []);

  const validateDetails = () => {
    const input = buildInput(draft);
    if (!input) return false;
    const res = requestInputSchema.safeParse(input);
    if (res.success) {
      setErrors({});
      return true;
    }
    const all = flattenIssues(res.error);
    const relevant = Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith("files") && !k.startsWith("links")));
    setErrors(relevant);
    if (Object.keys(relevant).length === 0) return true;
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>("[aria-invalid='true'], [role='alert']");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) el.focus({ preventScroll: true });
    }, 30);
    return false;
  };

  const validateFiles = () => {
    if (uploading) {
      setFormError("Palaukite, kol bus įkelti visi failai.");
      return false;
    }
    if (draft.files.some((f) => f.status === "error" || f.status === "interrupted")) {
      setFormError("Kai kurių failų įkelti nepavyko. Pašalinkite juos arba įkelkite iš naujo.");
      return false;
    }
    if (draft.category === "music" && completedUploads(draft.files).length === 0 && draft.links.length === 0) {
      setFormError("Įkelkite bent vieną muzikos failą arba pridėkite nuorodą į jį.");
      return false;
    }
    setFormError(null);
    return true;
  };

  const next = () => {
    setFormError(null);
    if (draft.step === 1 && !validateDetails()) return;
    if (draft.step === 2 && !validateFiles()) return;
    goTo(Math.min(draft.step + 1, 3));
  };

  const back = () => {
    setFormError(null);
    goTo(Math.max(draft.step - 1, 0));
  };

  const submit = async () => {
    const input = buildInput(draft);
    if (!input || !validateFiles()) return;
    setSubmitting(true);
    setFormError(null);
    const res = await createRequest(input);
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error);
      if (res.fieldErrors && Object.keys(res.fieldErrors).some((k) => !k.startsWith("files") && !k.startsWith("links"))) {
        setErrors(res.fieldErrors);
        goTo(1);
      }
      return;
    }
    localStorage.removeItem(storageKey(userId));
    setSuccess(res.data);
    window.scrollTo({ top: 0 });
    router.refresh();
  };

  const startOver = () => {
    completedUploads(draft.files).forEach((f) => void discardUpload("request-files", f.path));
    localStorage.removeItem(storageKey(userId));
    setDraft(emptyDraft(null));
    setUploaderKey((k) => k + 1);
    setErrors({});
    setRestored(false);
    toast.show({ tone: "info", title: "Juodraštis išvalytas" });
  };

  const summary = useMemo(() => (draft.category ? describeFormData(draft.category, draft.details[draft.category] as Json) : []), [draft.category, draft.details]);

  if (success) {
    return (
      <div className="mx-auto max-w-xl animate-fade-in-up py-6 text-center sm:py-12">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-3xl bg-success-soft text-success ring-8 ring-success-soft/50">
          <CheckCircle2 className="size-8" aria-hidden />
        </div>
        <h1 className="font-display text-[1.9rem] font-bold tracking-[-0.03em]">Užklausa pateikta!</h1>
        <p className="mt-3 text-muted">Gavome jūsų užklausą. Apie jos eigą informuosime pranešimais – juos matysite platformoje.</p>
        <div className="mx-auto mt-8 max-w-xs rounded-2xl border border-border bg-surface px-6 py-5 shadow-sm">
          <p className="text-xs font-semibold tracking-wide text-subtle uppercase">Užklausos numeris</p>
          <p className="mt-1 font-display text-2xl font-bold tracking-tight text-ink tabular-nums" data-testid="request-number">
            {success.requestNumber}
          </p>
        </div>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href={`/app/requests/${success.id}`}>Peržiūrėti užklausą</ButtonLink>
          <ButtonLink href="/app/dashboard" variant="secondary">
            Grįžti į pradžią
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (!loaded) {
    return <div className="h-96 animate-pulse rounded-2xl bg-surface-3" aria-label="Įkeliama" />;
  }

  const category = draft.category;

  return (
    <div className="mx-auto max-w-3xl">
      <Stepper current={draft.step} />

      {restored ? (
        <Alert
          tone="info"
          className="mb-5"
          title="Atkūrėme jūsų neužbaigtą užklausą"
          action={
            <button type="button" onClick={startOver} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold hover:bg-white/50">
              <RotateCcw className="size-3.5" aria-hidden /> Pradėti iš naujo
            </button>
          }
        >
          Pildykite toliau – viskas išsaugoma automatiškai šiame įrenginyje.
        </Alert>
      ) : null}

      <h1 ref={headingRef} tabIndex={-1} className="mb-1 font-display text-[1.6rem] font-bold tracking-[-0.025em] outline-none sm:text-[1.9rem]">
        {draft.step === 0 ? "Kokios pagalbos reikia?" : draft.step === 3 ? "Peržiūrėkite užklausą" : category ? CATEGORY_META[category].label : ""}
      </h1>
      <p className="mb-6 text-muted">
        {draft.step === 0
          ? "Pasirinkite tinkamiausią variantą – forma prisitaikys prie jūsų poreikio."
          : draft.step === 1
            ? "Užpildykite informaciją. Žvaigždute (*) pažymėti laukai privalomi."
            : draft.step === 2
              ? "Pridėkite failus arba nuorodas. Šis žingsnis neprivalomas, jei failų nereikia."
              : "Patikrinkite, ar viskas teisinga, ir pateikite užklausą."}
      </p>

      {formError ? (
        <Alert tone="danger" className="mb-5">
          {formError}
        </Alert>
      ) : null}

      {draft.step === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Pagalbos kategorija">
          {CATEGORY_ORDER.map((c) => {
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setDraft((d) => ({ ...d, category: c }));
                  setErrors({});
                  goTo(1);
                }}
                className={cn(
                  "group flex items-start gap-4 rounded-2xl border bg-surface p-5 text-left shadow-xs transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:shadow-md",
                  active ? "border-accent shadow-[0_0_0_1px_var(--accent)]" : "border-border hover:border-border-strong",
                )}
              >
                <CategoryIcon category={c} className="size-12 rounded-2xl" iconClassName="size-6" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink group-hover:text-accent">{CATEGORY_META[c].label}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted">{CATEGORY_META[c].description}</span>
                </span>
                <ArrowRight className="mt-1 size-5 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden />
              </button>
            );
          })}
        </div>
      ) : null}

      {draft.step === 1 && category ? (
        <>
          {category === "music" ? <MusicFields common={draft.common} setCommon={setCommon} value={draft.details.music} onChange={(v) => setDetails("music", v)} errors={errors} /> : null}
          {category === "event" ? <EventFields common={draft.common} setCommon={setCommon} value={draft.details.event} onChange={(v) => setDetails("event", v)} errors={errors} /> : null}
          {category === "computer" ? <ComputerFields common={draft.common} setCommon={setCommon} value={draft.details.computer} onChange={(v) => setDetails("computer", v)} errors={errors} /> : null}
          {category === "software" ? <SoftwareFields common={draft.common} setCommon={setCommon} value={draft.details.software} onChange={(v) => setDetails("software", v)} errors={errors} /> : null}
          {category === "documents" ? <DocumentsFields common={draft.common} setCommon={setCommon} value={draft.details.documents} onChange={(v) => setDetails("documents", v)} errors={errors} /> : null}
          {category === "other" ? <OtherFields common={draft.common} setCommon={setCommon} value={draft.details.other} onChange={(v) => setDetails("other", v)} errors={errors} /> : null}
        </>
      ) : null}

      {/* Įkėlimo komponentas lieka sumontuotas, kad įkėlimas nenutrūktų pereinant tarp žingsnių. */}
      {category ? (
        <div className={cn("space-y-5", draft.step !== 2 && "hidden")}>
          <Section title={FILE_HINTS[category].title} description={FILE_HINTS[category].description}>
            <FileUploader
              key={uploaderKey}
              bucket="request-files"
              folder={userId}
              maxBytes={maxBytes}
              initialItems={draft.files}
              onChange={onFilesChange}
              reorderable={category === "music"}
              label={category === "computer" ? "Pridėkite nuotraukų ar failų" : "Pasirinkite failus"}
            />
          </Section>
          <Section title={category === "event" ? "Pageidaujamų dainų ir kitos nuorodos" : "Nuorodos"} description="Pvz., „Google Drive“, „OneDrive“ ar kita tiesioginė failo nuoroda.">
            <LinksEditor links={draft.links} onChange={(links) => setDraft((d) => ({ ...d, links }))} />
          </Section>
        </div>
      ) : null}

      {draft.step === 3 && category ? (
        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-surface shadow-xs">
            <div className="flex items-start gap-4 border-b border-border p-5 sm:p-6">
              <CategoryIcon category={category} className="size-12 rounded-2xl" iconClassName="size-6" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold tracking-wide text-subtle uppercase">{CATEGORY_META[category].label}</p>
                <h2 className="mt-1 font-display text-xl font-semibold tracking-[-0.01em] break-words">{draft.common.title}</h2>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                  {category === "event" && draft.details.event.event_date ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="size-4" aria-hidden /> Renginys: {formatPlainDateLong(draft.details.event.event_date)}
                    </span>
                  ) : draft.common.due_date ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="size-4" aria-hidden /> Terminas: {formatPlainDateLong(draft.common.due_date)}
                    </span>
                  ) : (
                    <span>Terminas nenurodytas</span>
                  )}
                  {draft.common.urgent ? <span className="font-medium text-warning">Pažymėta kaip skubi</span> : null}
                </div>
              </div>
              <button type="button" onClick={() => goTo(1)} className="shrink-0 rounded-lg px-2 py-1 text-sm font-medium text-accent hover:bg-accent-soft">
                Keisti
              </button>
            </div>
            <div className="space-y-6 p-5 sm:p-6">
              {draft.common.description ? (
                <div>
                  <h4 className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">Aprašymas</h4>
                  <p className="text-sm leading-relaxed break-words whitespace-pre-line text-ink">{draft.common.description}</p>
                </div>
              ) : null}
              <SummarySections sections={summary} />
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-display font-semibold">Failai ir nuorodos</h3>
              <button type="button" onClick={() => goTo(2)} className="rounded-lg px-2 py-1 text-sm font-medium text-accent hover:bg-accent-soft">
                Keisti
              </button>
            </div>
            {completedUploads(draft.files).length === 0 && draft.links.length === 0 ? (
              <p className="text-sm text-muted">Failų ir nuorodų nepridėta.</p>
            ) : (
              <ul className="space-y-2">
                {completedUploads(draft.files).map((f, i) => (
                  <li key={f.path} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                    {category === "music" ? <span className="w-5 text-center text-xs font-semibold text-muted">{i + 1}.</span> : null}
                    <FileIcon mime={f.type} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.name}</span>
                    <span className="text-xs text-muted">{formatFileSize(f.size)}</span>
                  </li>
                ))}
                {draft.links.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-3 text-ink-2" aria-hidden>
                      <Link2 className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      {l.label ? <span className="block truncate text-sm font-medium">{l.label}</span> : null}
                      <span className="block truncate text-sm text-accent">{l.url}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {/* Navigacija tarp žingsnių */}
      {draft.step > 0 ? (
        <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+68px)] z-10 mt-6 -mx-4 border-t border-border bg-bg/95 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:mt-8 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none lg:bottom-0">
          <div className="flex items-center justify-between gap-3">
            <Button variant="secondary" onClick={back} disabled={submitting}>
              <ArrowLeft className="size-4" aria-hidden />
              {draft.step === 3 ? "Grįžti ir redaguoti" : "Atgal"}
            </Button>
            {draft.step < 3 ? (
              <Button onClick={next} disabled={draft.step === 2 && uploading}>
                {draft.step === 2 && uploading ? (
                  <>
                    <Paperclip className="size-4" aria-hidden />
                    Keliami failai…
                  </>
                ) : (
                  <>
                    Toliau
                    <ArrowRight className="size-4" aria-hidden />
                  </>
                )}
              </Button>
            ) : (
              <Button onClick={submit} loading={submitting} disabled={uploading} size="lg">
                {!submitting ? <Send className="size-4" aria-hidden /> : null}
                Pateikti užklausą
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-8 text-center text-sm text-muted">
          Nežinote, kurią pasirinkti?{" "}
          <button type="button" className="font-medium text-accent hover:underline" onClick={() => { setDraft((d) => ({ ...d, category: "other" })); goTo(1); }}>
            Rinkitės „Kita užklausa“
          </button>{" "}
          – aprašykite savais žodžiais.
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {`Žingsnis ${draft.step + 1} iš ${STEPS.length}: ${STEPS[draft.step]}`}
      </p>
      <div className="mt-6 text-center text-xs text-subtle">
        <Link href="/app/requests" className="hover:text-ink">
          Atšaukti ir grįžti į užklausų sąrašą
        </Link>
      </div>
    </div>
  );
}

function Stepper({ current }: { current: number }) {
  return (
    <nav aria-label="Užklausos pildymo žingsniai" className="mb-7">
      <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted sm:hidden">
        <span>
          Žingsnis {current + 1} iš {STEPS.length}
        </span>
        <span className="text-ink">{STEPS[current]}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-3 sm:hidden" aria-hidden>
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${((current + 1) / STEPS.length) * 100}%` }} />
      </div>
      <ol className="hidden items-center gap-2 sm:flex">
        {STEPS.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label} className="flex flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  done ? "bg-accent text-white" : active ? "bg-ink text-white" : "bg-surface-3 text-muted",
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : i + 1}
              </span>
              <span className={cn("text-sm font-medium whitespace-nowrap", active ? "text-ink" : "text-muted")}>{label}</span>
              {i < STEPS.length - 1 ? <span className={cn("mx-1 h-px flex-1", done ? "bg-accent" : "bg-border")} aria-hidden /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
