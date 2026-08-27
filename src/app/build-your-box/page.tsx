
import { getProducts } from "@/lib/queries";
import StoreHeader from "@/components/StoreHeader";
import BuildYourBox from "@/components/BuildYourBox";
export const dynamic = "force-dynamic";
export default async function BuildYourBoxPage() {
  const products = await getProducts();
    

  return (
    <main className="min-h-screen bg-[var(--background)]">
      <StoreHeader />

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <BuildYourBox products={products} />
      </div>
    </main>
  );
}