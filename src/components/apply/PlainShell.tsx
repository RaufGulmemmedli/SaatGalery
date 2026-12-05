import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

/** Linklə açılan səhifələr üçün sadə qabıq: mağaza menyusu və səbət yoxdur */
export function PlainShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-cream">
        <div className="mx-auto flex h-16 max-w-xl items-center justify-center px-4">
          <Link href="/" aria-label="Saat Gallery" className="text-ink">
            <Logo size={21} />
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-6 sm:pt-10">{children}</main>
    </>
  );
}
