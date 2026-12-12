/** URL su atnaujintais paieškos parametrais (tušti pašalinami). */
export function withParams(path: string, current: Record<string, string | undefined>, patch: Record<string, string | undefined | null>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}
