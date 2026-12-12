import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="text-sm font-semibold text-accent">404</p>
        <h1 className="mt-2 text-2xl font-semibold">Puslapis nerastas</h1>
        <p className="mt-2 text-muted">Puslapis neegzistuoja arba neturite teisių jo matyti.</p>
        <ButtonLink href="/dashboard" className="mt-6">Į pagrindinį skydą</ButtonLink>
      </div>
    </main>
  );
}
