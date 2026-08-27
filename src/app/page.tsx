// import Image from "next/image";

// export default function Home() {
//   return (
//     <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
//       <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
//         <Image
//           className="dark:invert h-5 w-[100px]"
//           src="/next.svg"
//           alt="Next.js logo"
//           width={100}
//           height={20}
//           priority
//         />
//         <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
//           <h1 className="max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
//             To get started, edit the{" "}
//             <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-white/[.08]">
//               page.tsx
//             </code>{" "}
//             file.
//           </h1>
//           <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400">
//             Looking for a starting point or more instructions? Head over to{" "}
//             <a
//               href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//               className="font-medium text-zinc-950 dark:text-zinc-50"
//             >
//               Templates
//             </a>{" "}
//             or the{" "}
//             <a
//               href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//               className="font-medium text-zinc-950 dark:text-zinc-50"
//             >
//               Learning
//             </a>{" "}
//             center.
//           </p>
//         </div>
//         <div className="flex flex-col gap-4 text-base font-medium sm:flex-row">
//           <a
//             className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] md:w-[158px]"
//             href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//             target="_blank"
//             rel="noopener noreferrer"
//           >
//             <Image
//               className="dark:invert h-[14px] w-4"
//               src="/vercel.svg"
//               alt="Vercel logomark"
//               width={16}
//               height={14}
//             />
//             Deploy Now
//           </a>
//           <a
//             className="flex h-12 w-full items-center justify-center rounded-full border border-solid border-black/[.08] px-5 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a] md:w-[158px]"
//             href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//             target="_blank"
//             rel="noopener noreferrer"
//           >
//             Documentation
//           </a>
//         </div>
//       </main>
//     </div>
//   );
// }
import { getProducts } from "@/lib/queries";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";
import StoreHeader from "@/components/StoreHeader";
 export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getProducts();
 

  return (
    <main className="min-h-screen bg-[var(--background)]">
      <StoreHeader />
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20">
        <section className="mb-16 grid gap-8 md:grid-cols-[1fr_340px] md:items-end">
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--coral)]">
              Objects with a point of view
            </p>
            <h1 className="max-w-3xl font-serif text-5xl leading-[0.95] tracking-tight text-[var(--ink)] sm:text-7xl">
              Make room for the good stuff.
            </h1>
          </div>
          <div className="border-l-2 border-[var(--coral)] pl-5 text-sm leading-6 text-[var(--muted)]">
            A small, useful collection for slower mornings, better work, and the rituals in between.
          </div>
        </section>

        <div className="mb-6 flex items-center justify-between border-b border-[var(--line)] pb-4">
          <p className="text-sm font-medium text-[var(--ink)]">The collection</p>
          <p className="text-sm text-[var(--muted)]">{products.length} pieces</p>
        </div>

        <div className="grid grid-cols-1 gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
        <Link href="/api/cart" className="mt-16 inline-flex items-center gap-3 border-b-2 border-[var(--ink)] pb-2 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--coral)] hover:text-[var(--coral)]">
          Review your cart <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </main>
  );
}