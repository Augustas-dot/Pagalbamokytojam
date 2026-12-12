import type { FormState } from "@/lib/types";
import { Alert } from "./alert";

export function FormMessage({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error) return <Alert tone="danger">{state.error}</Alert>;
  if (state.ok && state.message) return <Alert tone="success">{state.message}</Alert>;
  return null;
}
