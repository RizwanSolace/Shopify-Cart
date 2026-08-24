import Link from "next/link";

export default function StoreHeader() {
  return (
    <header className="border-b border-[var(--line)] bg-[var(--paper)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--coral)] text-sm font-bold text-white transition-transform group-hover:rotate-12">
            S
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-[var(--ink)]">
            Studio Supply
          </span>
        </Link>
          <Link
            href="/account"
            className="transition-colors hover:text-[var(--ink)]"
          >
            My Account
          </Link>

        <nav className="flex items-center gap-5 text-sm font-medium text-[var(--muted)] sm:gap-8">
          <Link href="/" className="transition-colors hover:text-[var(--ink)]">
            Shop
          </Link>
          <Link
            href="/api/cart"
            className="group flex items-center gap-2 transition-colors hover:text-[var(--ink)]"
          >
            Cart
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--line)] bg-white text-xs text-[var(--ink)] transition-colors group-hover:border-[var(--ink)]">
              →
            </span>

          </Link>
        </nav>
      </div>
    </header>
  );
}
