"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div>
        <h1 className="text-xl font-semibold">Įvyko klaida</h1>
        <p className="mt-2 text-muted">Nepavyko įkelti puslapio. Bandykite dar kartą.</p>
        <Button className="mt-5" onClick={() => reset()}>Bandyti dar kartą</Button>
      </div>
    </main>
  );
}
