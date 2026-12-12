import { BrandPanel, MobileBrand } from "@/components/auth/brand-panel";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-surface">
      <BrandPanel />
      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[400px] animate-rise">
          <MobileBrand />
          {children}
        </div>
      </main>
    </div>
  );
}
