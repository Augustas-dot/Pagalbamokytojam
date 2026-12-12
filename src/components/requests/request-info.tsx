import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SummarySections } from "./summary-sections";
import { describeFormData } from "@/lib/requests/describe";
import type { RequestRow } from "@/lib/types";

export function RequestInfo({ request }: { request: RequestRow }) {
  const sections = describeFormData(request.category, request.form_data);
  return (
    <Card>
      <CardHeader title="Užklausos informacija" />
      <CardBody className="space-y-6">
        {request.description ? (
          <div>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">Aprašymas</h3>
            <p className="text-[0.95rem] leading-relaxed break-words whitespace-pre-line text-ink">{request.description}</p>
          </div>
        ) : null}
        <SummarySections sections={sections} />
        {!request.description && sections.length === 0 ? <p className="text-sm text-muted">Papildomos informacijos nepateikta.</p> : null}
      </CardBody>
    </Card>
  );
}
