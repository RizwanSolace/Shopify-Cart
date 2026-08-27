"use client";

import { useState } from "react";

type Product = {
  id: string;
  title: string;
  handle: string;

  featuredImage: {
    url: string;
    altText: string | null;
  } | null;

  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };

  variants: {
    nodes: Array<{
      id: string;
      availableForSale: boolean;
    }>;
  };
};

type BuildYourBoxProps = {
  products: Product[];
};

export default function BuildYourBox({
  products,
}: BuildYourBoxProps) {
  const [selectedProducts, setSelectedProducts] =
    useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  function toggleProduct(variantId: string) {
    setAdded(false);

    setSelectedProducts((current) => {
      if (current.includes(variantId)) {
        return current.filter((id) => id !== variantId);
      }

      return [...current, variantId];
    });
  }

  const selectedCount = selectedProducts.length;

  const discount =
    selectedCount >= 6
      ? 15
      : selectedCount >= 4
        ? 10
        : selectedCount >= 2
          ? 5
          : 0;

  async function addBoxToCart() {
    if (selectedCount < 2) {
      return;
    }

    try {
      setLoading(true);
      setAdded(false);

      // One ID for the entire box.
      const bundleGroup = crypto.randomUUID();

      for (const merchandiseId of selectedProducts) {
        const response = await fetch("/api/cart/add", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            merchandiseId,
            quantity: 1,
            bundleGroup,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ?? "Unable to add product to cart"
          );
        }
      }

      setAdded(true);
   
    } catch (error) {
      console.error(error);
      alert("Unable to add box to cart");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      {/* Header */}
      <div className="mb-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--coral)]">
          Build Your Box
        </p>

        <h1 className="mt-3 font-serif text-5xl leading-none tracking-tight text-[var(--ink)] sm:text-6xl">
          Create your perfect box
        </h1>

        <p className="mx-auto mt-5 max-w-2xl leading-7 text-[var(--muted)]">
          Choose your favorite products and unlock
          automatic bundle savings at checkout.
        </p>
      </div>

      {/* Selection summary */}
      <div className="mb-8 flex flex-col gap-5 border-y border-[var(--line)] py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
            Your box
          </p>

          <p className="mt-1 text-2xl font-semibold text-[var(--ink)]">
            {selectedCount}{" "}
            {selectedCount === 1 ? "product" : "products"}
          </p>
        </div>

        <div className="sm:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
            Bundle saving
          </p>

          <p className="mt-1 text-2xl font-semibold text-[var(--coral)]">
            {discount > 0
              ? `${discount}% OFF`
              : "Select 2+ products"}
          </p>
        </div>
      </div>

      {/* Product grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => {
          const variant = product.variants.nodes[0];

          if (!variant) {
            return null;
          }

          const selected = selectedProducts.includes(
            variant.id
          );

          const price =
            product.priceRange.minVariantPrice;

          return (
            <button
              key={product.id}
              type="button"
              disabled={!variant.availableForSale}
              onClick={() => toggleProduct(variant.id)}
              className={`group overflow-hidden text-left transition ${
                selected
                  ? "ring-2 ring-[var(--teal)]"
                  : "ring-1 ring-[var(--line)]"
              } ${
                !variant.availableForSale
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              }`}
            >
              {/* Image */}
              {product.featuredImage ? (
                <img
                  src={product.featuredImage.url}
                  alt={
                    product.featuredImage.altText ??
                    product.title
                  }
                  className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex aspect-[4/5] items-center justify-center bg-[#e4ded2] text-sm text-[var(--muted)]">
                  No image
                </div>
              )}

              {/* Details */}
              <div className="bg-[var(--paper)] p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-xl text-[var(--ink)]">
                      {product.title}
                    </h2>

                    <p className="mt-2 text-sm text-[var(--muted)]">
                      {price.currencyCode} {price.amount}
                    </p>
                  </div>

                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center border text-sm font-semibold ${
                      selected
                        ? "border-[var(--teal)] bg-[var(--teal)] text-white"
                        : "border-[var(--line)] text-[var(--muted)]"
                    }`}
                  >
                    {selected ? "✓" : "+"}
                  </span>
                </div>

                <p className="mt-3 text-xs text-[var(--muted)]">
                  {selected
                    ? "Selected for your box"
                    : variant.availableForSale
                      ? "Add to your box"
                      : "Sold out"}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Add box */}
      <div className="mt-12">
        <button
          type="button"
          onClick={addBoxToCart}
          disabled={selectedCount < 2 || loading}
          className="w-full bg-[var(--teal)] px-6 py-4 font-semibold text-white transition hover:bg-[#114b49] disabled:cursor-not-allowed disabled:bg-[#aaa69d]"
        >
          {loading
            ? "Adding Your Box..."
            : added
              ? "Box Added to Cart ✓"
              : selectedCount < 2
                ? "Select at Least 2 Products"
                : `Add ${selectedCount} Products to Cart`}
        </button>

        <p className="mt-3 text-center text-sm text-[var(--muted)]">
          {selectedCount < 2
            ? "Select at least 2 products to unlock bundle savings."
            : `Your ${selectedCount}-product box qualifies for ${discount}% OFF.`}
        </p>
      </div>
    </section>
  );
}