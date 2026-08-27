import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductByHandle } from "@/lib/queries";
import AddToCartButton from "@/components/AddToCartButton";
import StoreHeader from "@/components/StoreHeader";
//import { useState } from "react";

type ProductPageProps = {
  params: Promise<{
    handle: string;
  }>;
};

export default async function ProductPage({
  params,
}: ProductPageProps) {
  const { handle } = await params;
  // const [bundleGroup] = useState(() => crypto.randomUUID());

  const product = await getProductByHandle(handle);

  if (!product) {
    notFound();
  }

  const price = product.priceRange.minVariantPrice;

  return (
    <main className="min-h-screen bg-[var(--background)]">
      <StoreHeader />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          <span aria-hidden="true">←</span> Back to collection
        </Link>

        <div className="grid gap-12 md:grid-cols-2">
          {/* Product Images */}
          <div>
            {product.featuredImage ? (
              <img
                src={product.featuredImage.url}
                alt={
                  product.featuredImage.altText ??
                  product.title
                }
                className="aspect-square w-full object-cover"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                No image available
              </div>
            )}

            <div className="mt-4 grid grid-cols-4 gap-3">
              {product.images.nodes.map((image, index) => (
                <img
                  key={`${image.url}-${index}`}
                  src={image.url}
                  alt={image.altText ?? product.title}
                  className="aspect-square rounded-lg border object-cover"
                />
              ))}
            </div>
          </div>

          {/* Product Information */}
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--coral)]">
              Studio essential
            </p>

            <h1 className="font-serif text-5xl leading-none tracking-tight text-[var(--ink)] sm:text-6xl">
              {product.title}
            </h1>

            <p className="mt-6 text-xl font-medium text-[var(--muted)]">
              {price.currencyCode} {price.amount}
            </p>

            <div className="mt-8">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink)]">
                Details
              </h2>

              <p className="max-w-lg leading-7 text-[var(--muted)]">
                {product.description ||
                  "No description available."}
              </p>
            </div>

            {/* Variants */}
            {product.variants.nodes.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink)]">
                  Choose an option
                </h2>

                <div className="space-y-3">
                  {product.variants.nodes.map((variant) => (
                    <div
                      key={variant.id}
                      className="border border-[var(--line)] bg-[var(--paper)] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {variant.title}
                        </span>

                        <span className="text-sm text-[var(--muted)]">
                          {variant.price.currencyCode}{" "}
                          {variant.price.amount}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {variant.availableForSale
                          ? "In stock"
                          : "Sold out"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <AddToCartButton
              merchandiseId={product.variants.nodes[0].id}
              disabled={!product.availableForSale}
             
            />
          </div>
        </div>
      </div>
    </main>
  );
}