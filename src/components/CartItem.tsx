"use client";

import { useState } from "react";
import Link from "next/link";

type CartItemProps = {
  line: {
    id: string;
    quantity: number;

    merchandise: {
      id: string;
      title: string;

      product: {
        id: string;
        title: string;
        handle: string;

        featuredImage: {
          url: string;
          altText: string | null;
        } | null;
      };

      price: {
        amount: string;
        currencyCode: string;
      };
    };
  };
};

export default function CartItem({
  line,
}: CartItemProps) {
  const [quantity, setQuantity] = useState(
    line.quantity
  );

  const [loading, setLoading] = useState(false);

  const product = line.merchandise.product;
  const price = line.merchandise.price;

  async function updateQuantity(
    newQuantity: number
  ) {
    if (newQuantity < 1) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "/api/cart/update",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "update",
            lineId: line.id,
            quantity: newQuantity,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Unable to update cart"
        );
      }

      setQuantity(newQuantity);

      window.location.reload();
    } catch (error) {
      console.error(error);
      alert("Unable to update quantity");
    } finally {
      setLoading(false);
    }
  }

  async function removeItem() {
    try {
      setLoading(true);

      const response = await fetch(
        "/api/cart/update",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "remove",
            lineId: line.id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Unable to remove item"
        );
      }

      window.location.reload();
    } catch (error) {
      console.error(error);
      alert("Unable to remove item");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex gap-4 border-b border-[var(--line)] py-5 sm:gap-6">
      {product.featuredImage && (
        <img
          src={product.featuredImage.url}
          alt={
            product.featuredImage.altText ??
            product.title
          }
          className="h-24 w-24 object-cover sm:h-32 sm:w-32"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href={`/products/${product.handle}`}
            className="font-serif text-xl text-[var(--ink)] hover:text-[var(--coral)]"
          >
            {product.title}
          </Link>

          <p className="mt-1 text-sm text-[var(--muted)]">
            {line.merchandise.title}
          </p>

          <p className="mt-2 text-sm font-medium text-[var(--muted)]">
            {price.currencyCode} {price.amount}
          </p>

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() =>
                updateQuantity(quantity - 1)
              }
              disabled={loading || quantity <= 1}
              className="h-9 w-9 border border-[var(--line)] text-lg hover:bg-white disabled:opacity-40"
            >
              −
            </button>

            <span className="min-w-8 text-center">
              {quantity}
            </span>

            <button
              onClick={() =>
                updateQuantity(quantity + 1)
              }
              disabled={loading}
              className="h-9 w-9 border border-[var(--line)] text-lg hover:bg-white disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            onClick={removeItem}
            disabled={loading}
            className="mt-3 text-sm text-[var(--coral)] hover:underline disabled:opacity-40"
          >
            Remove
          </button>
        </div>

        <p className="text-right text-lg font-semibold text-[var(--ink)]">
          {price.currencyCode}{" "}
          {(Number(price.amount) * quantity).toFixed(2)}
        </p>
      </div>
    </div>
  );
}