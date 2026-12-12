import Image from "next/image";

/** Kairysis prisijungimo puslapių skydelis su oficialiu logotipu. */
export function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-sidebar text-white lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:p-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "22px 22px" }}
        aria-hidden
      />
      <div className="relative flex items-center gap-3 text-sm text-sidebar-ink">
        <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
        Uždara sistema – tik patvirtintiems nariams
      </div>
      <div className="relative">
        <Image src="/logo-white.png" alt="VDU „Rasos“ gimnazijos Mokinių tarybos logotipas" width={168} height={168} priority className="mb-10 opacity-95" />
        <h2 className="max-w-md text-[34px] leading-tight font-semibold tracking-tight">
          VDU „Rasos“ gimnazijos Mokinių taryba
        </h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-sidebar-ink">
          Vidinė darbo platforma: susirinkimai, lankomumas, komitetų veikla ir pranešimai – vienoje vietoje.
        </p>
      </div>
      <p className="relative text-xs text-sidebar-muted">© {new Date().getFullYear()} Mokinių taryba</p>
    </aside>
  );
}

export function MobileBrand() {
  return (
    <div className="mb-8 flex items-center gap-3 lg:hidden">
      <Image src="/logo.png" alt="Mokinių tarybos logotipas" width={52} height={52} priority />
      <div>
        <p className="text-[13px] text-muted">VDU „Rasos“ gimnazijos</p>
        <p className="font-semibold">Mokinių taryba</p>
      </div>
    </div>
  );
}
