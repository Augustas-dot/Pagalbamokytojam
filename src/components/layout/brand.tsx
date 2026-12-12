import { cn } from "@/lib/cn";

/** Numatytasis platformos pavadinimas, kuriam nubraižytas žodženklis „pagalba“. */
const WORDMARK_NAME = "pagalba";

/**
 * Platformos logotipas ir pavadinimas (keičiami nustatymuose).
 * Numatytuoju pavadinimu ir be įkelto logotipo rodomas žodženklis „pagalba“;
 * kitu pavadinimu – ženklas ir pavadinimo tekstas.
 */
export function Brand({ name, logoUrl, className, size = "md", subtitle }: { name: string; logoUrl?: string | null; className?: string; size?: "md" | "lg"; subtitle?: string }) {
  if (!logoUrl && name.trim().toLowerCase() === WORDMARK_NAME) {
    return (
      <span className={cn("inline-flex flex-col items-start gap-1.5", className)}>
        <BrandWordmark title={name} className={size === "lg" ? "h-12" : "h-7"} />
        {subtitle ? <span className="text-[0.7rem] leading-none font-medium tracking-wide text-subtle uppercase">{subtitle}</span> : null}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className={cn("rounded-lg object-contain", size === "lg" ? "size-11" : "size-8")} />
      ) : (
        <BrandMark className={size === "lg" ? "size-11" : "size-8"} small={size !== "lg"} />
      )}
      <span className="flex flex-col leading-none">
        <span className={cn("font-display font-extrabold tracking-[0.02em] text-ink", size === "lg" ? "text-xl" : "text-[1.02rem]")}>{name}</span>
        {subtitle ? <span className="mt-1 text-[0.7rem] font-medium tracking-wide text-subtle uppercase">{subtitle}</span> : null}
      </span>
    </span>
  );
}

/** Žodženklis „pagalba“: p – kalbos burbulas akcento spalva, kitos raidės – teksto spalva. */
export function BrandWordmark({ title, className }: { title: string; className?: string }) {
  return (
    <svg viewBox="0 0 721 200" role="img" aria-label={title} className={cn("w-auto shrink-0 text-ink", className)}>
      <path fill="var(--accent)" d={WORDMARK_P} />
      <path fill="currentColor" d={WORDMARK_REST} />
    </svg>
  );
}

/** Ženklas: balta p raidė akcento spalvos kvadrate tolydžiais kampais. `small` – storesnė versija 16–32 px dydžiams. */
export function BrandMark({ className, small = false }: { className?: string; small?: boolean }) {
  return (
    <svg viewBox="0 0 512 512" className={cn("shrink-0", className)} aria-hidden>
      <path fill="var(--accent)" d={small ? MARK_SQUIRCLE_SMALL : MARK_SQUIRCLE} />
      <path fill="#fff" d={small ? MARK_P_SMALL : MARK_P} />
    </svg>
  );
}

// Kelių duomenys sugeneruoti iš ženklo geometrijos (x aukštis = 100 vienetų); rankomis nekeisti.
const WORDMARK_P = "M104 98C104 69.28 80.72 46 52 46C23.28 46 0 69.28 0 98L0 200L23 177L23 141.17C31.28 146.75 41.26 150 52 150C80.72 150 104 126.72 104 98ZM79 98C79 115.4 66.46 129.5 51 129.5C35.54 129.5 23 115.4 23 98C23 80.6 35.54 66.5 51 66.5C66.46 66.5 79 80.6 79 98Z";
const WORDMARK_REST = "M309.5 160C309.5 167.17 303.25 173.62 293.73 176.26C284.21 178.91 273.35 177.23 266.32 172.01C259.29 166.79 257.51 159.1 261.84 152.6L250.58 147.92L236.56 161.94C237.13 170.77 241.59 179.37 249.59 186.08C263.08 197.4 283.94 201.06 302.22 195.32C320.5 189.57 332.5 175.57 332.5 160L332.5 48L309.5 48L309.5 54.83C301.22 49.25 291.24 46 280.5 46C251.78 46 228.5 69.28 228.5 98C228.5 126.72 251.78 150 280.5 150C291.24 150 301.22 146.75 309.5 141.17ZM608.5 98C608.5 69.28 585.22 46 556.5 46C545.76 46 535.78 49.25 527.5 54.83L527.5 0L504.5 0L504.5 148L527.5 148L527.5 141.17C535.78 146.75 545.76 150 556.5 150C585.22 150 608.5 126.72 608.5 98ZM698 148L721 148L721 48L698 48L698 54.83C689.72 49.25 679.74 46 669 46C640.28 46 617 69.28 617 98C617 126.72 640.28 150 669 150C679.74 150 689.72 146.75 698 141.17ZM193.5 148L216.5 148L216.5 48L193.5 48L193.5 54.83C185.22 49.25 175.24 46 164.5 46C135.78 46 112.5 69.28 112.5 98C112.5 126.72 135.78 150 164.5 150C175.24 150 185.22 146.75 193.5 141.17ZM425.5 148L448.5 148L448.5 48L425.5 48L425.5 54.83C417.22 49.25 407.24 46 396.5 46C367.78 46 344.5 69.28 344.5 98C344.5 126.72 367.78 150 396.5 150C407.24 150 417.22 146.75 425.5 141.17ZM465 148L488 148L488 0L465 0ZM583.5 98C583.5 115.4 570.96 129.5 555.5 129.5C540.04 129.5 527.5 115.4 527.5 98C527.5 80.6 540.04 66.5 555.5 66.5C570.96 66.5 583.5 80.6 583.5 98ZM698 98C698 115.4 685.46 129.5 670 129.5C654.54 129.5 642 115.4 642 98C642 80.6 654.54 66.5 670 66.5C685.46 66.5 698 80.6 698 98ZM193.5 98C193.5 115.4 180.96 129.5 165.5 129.5C150.04 129.5 137.5 115.4 137.5 98C137.5 80.6 150.04 66.5 165.5 66.5C180.96 66.5 193.5 80.6 193.5 98ZM309.5 98C309.5 115.4 296.96 129.5 281.5 129.5C266.04 129.5 253.5 115.4 253.5 98C253.5 80.6 266.04 66.5 281.5 66.5C296.96 66.5 309.5 80.6 309.5 98ZM425.5 98C425.5 115.4 412.96 129.5 397.5 129.5C382.04 129.5 369.5 115.4 369.5 98C369.5 80.6 382.04 66.5 397.5 66.5C412.96 66.5 425.5 80.6 425.5 98Z";
const MARK_SQUIRCLE = "M328.74 0c64.15 0 96.22 0 120.72 12.48a114.53 114.53 0 0 1 50.05 50.05c12.48 24.5 12.48 56.57 12.48 120.72L512 328.74c0 64.15 0 96.22 -12.48 120.72a114.53 114.53 0 0 1 -50.05 50.05c-24.5 12.48 -56.57 12.48 -120.72 12.48L183.26 512c-64.15 0 -96.22 0 -120.72 -12.48a114.53 114.53 0 0 1 -50.05 -50.05c-12.48 -24.5 -12.48 -56.57 -12.48 -120.72L0 183.26c0 -64.15 0 -96.22 12.48 -120.72a114.53 114.53 0 0 1 50.05 -50.05c24.5 -12.48 56.57 -12.48 120.72 -12.48Z";
const MARK_P = "M371.28 218.19C371.28 159 323.29 111.01 264.09 111.01C204.89 111.01 156.9 159 156.9 218.19L156.9 428.45L204.31 381.04L204.31 307.18C221.39 318.67 241.96 325.38 264.09 325.38C323.29 325.38 371.28 277.39 371.28 218.19ZM319.74 218.19C319.74 254.05 293.9 283.13 262.03 283.13C230.15 283.13 204.31 254.05 204.31 218.19C204.31 182.33 230.15 153.26 262.03 153.26C293.9 153.26 319.74 182.33 319.74 218.19Z";
const MARK_SQUIRCLE_SMALL = "M307.2 0c71.69 0 107.53 0 134.91 13.95a128 128 0 0 1 55.94 55.94c13.95 27.38 13.95 63.22 13.95 134.91L512 307.2c0 71.69 0 107.53 -13.95 134.91a128 128 0 0 1 -55.94 55.94c-27.38 13.95 -63.22 13.95 -134.91 13.95L204.8 512c-71.69 0 -107.53 0 -134.91 -13.95a128 128 0 0 1 -55.94 -55.94c-13.95 -27.38 -13.95 -63.22 -13.95 -134.91L0 204.8c0 -71.69 0 -107.53 13.95 -134.91a128 128 0 0 1 55.94 -55.94c27.38 -13.95 63.22 -13.95 134.91 -13.95Z";
const MARK_P_SMALL = "M398.5 224.27C398.5 149.68 338.03 89.22 263.45 89.22C188.86 89.22 128.4 149.68 128.4 224.27L128.4 447.62L201.12 374.9L201.12 344.1C219.76 353.82 240.96 359.31 263.45 359.31C338.03 359.31 398.5 298.85 398.5 224.27ZM320.58 224.27C320.58 262.99 293.84 294.39 260.85 294.39C227.86 294.39 201.12 262.99 201.12 224.27C201.12 185.54 227.86 154.14 260.85 154.14C293.84 154.14 320.58 185.54 320.58 224.27Z";
