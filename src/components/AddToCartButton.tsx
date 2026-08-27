"use client";

import { useState } from "react";

type AddToCartButtonProps = {
  merchandiseId: string;
  disabled?: boolean;
  bundleGroup?: string;
};

export default function AddToCartButton({
  merchandiseId,
  disabled = false,
  bundleGroup,
}: AddToCartButtonProps) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  async function handleAddToCart() {
    try {
      setLoading(true);
      setAdded(false);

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
          data.error ?? "Unable to add to cart"
        );
      }

      setAdded(true);
    } catch (error) {
      console.error(error);
      alert("Unable to add product to cart");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleAddToCart}
      disabled={disabled || loading}
      className="mt-10 w-full bg-[var(--teal)] px-6 py-4 font-semibold text-white transition hover:bg-[#114b49] disabled:cursor-not-allowed disabled:bg-[#aaa69d]"
    >
      {loading
        ? "Adding..."
        : added
          ? "Added to Cart ✓"
          : disabled
            ? "Sold Out"
            : "Add to Cart"}
    </button>
  );
}