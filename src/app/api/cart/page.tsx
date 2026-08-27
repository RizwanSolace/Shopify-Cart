import Link from "next/link";
import { cookies } from "next/headers";
import { getCart } from "@/lib/queries";
import CartItem from "@/components/CartItem";
import StoreHeader from "@/components/StoreHeader";

export default async function CartPage() {
  const cookieStore = await cookies();

  const cartId = cookieStore.get("cartId")?.value;

  if (!cartId) {
    return (
      <main className="min-h-screen bg-[var(--background)]">
        <StoreHeader />
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-20">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--coral)]">Your edit</p>
          <h1 className="font-serif text-5xl tracking-tight text-[var(--ink)]">
            Your Cart
          </h1>

          <p className="mt-5 text-[var(--muted)]">
            Your cart is empty.
          </p>

          <Link
            href="/"
            className="mt-8 inline-block bg-[var(--teal)] px-6 py-3 font-semibold text-white transition hover:bg-[#114b49]"
          >
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  const cart = await getCart(cartId);
      console.log(
  JSON.stringify(cart?.lines.nodes, null, 2)
);

  if (!cart || cart.lines.nodes.length === 0) {
    return (
      <main className="min-h-screen bg-[var(--background)]">
        <StoreHeader />
        <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-20">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--coral)]">Your edit</p>
          <h1 className="font-serif text-5xl tracking-tight text-[var(--ink)]">
            Your Cart
          </h1>

          <p className="mt-5 text-[var(--muted)]">
            Your cart is empty.
          </p>

          <Link
            href="/"
            className="mt-8 inline-block bg-[var(--teal)] px-6 py-3 font-semibold text-white transition hover:bg-[#114b49]"
          >
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)]">
      <StoreHeader />
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--coral)]">Your edit</p>
            <h1 className="font-serif text-5xl tracking-tight text-[var(--ink)]">
            Your Cart
          </h1>

          <Link
            href="/"
            className="text-sm text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Continue Shopping →
          </Link>
        </div>

        <div className="space-y-4">
          {cart.lines.nodes.map((line) => (
            <CartItem
              key={line.id}
              line={line}
            />
          ))}
        </div>
{/* 
        <div className="mt-10 border-t-2 border-[var(--ink)] pt-6 sm:ml-auto sm:max-w-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">
              Total
            </span>

            <span className="font-serif text-3xl text-[var(--ink)]">
              {cart.cost.totalAmount.currencyCode}{" "}
              {cart.cost.totalAmount.amount}
            </span>
          </div>

          <a
            href={cart.checkoutUrl}
            className="mt-6 block w-full bg-[var(--teal)] px-6 py-4 text-center font-semibold text-white hover:bg-[#114b49]"
          >
            Proceed to Checkout
          </a>
        </div> */}
      <div className="mt-10 border-t-2 border-[var(--ink)] pt-6 sm:ml-auto sm:max-w-sm">
  {(() => {
    const subtotal = cart.lines.nodes.reduce(
      (sum, line) =>
        sum + Number(line.cost.subtotalAmount.amount),
      0
    );

    const discount = cart.lines.nodes.reduce(
      (sum, line) =>
        sum +
        line.discountAllocations.reduce(
          (lineDiscount, allocation) =>
            lineDiscount +
            Number(allocation.discountedAmount.amount),
          0
        ),
      0
    );

    const total = Number(cart.cost.totalAmount.amount);
    const currency = cart.cost.totalAmount.currencyCode;

    return (
      <>
        <div className="space-y-3">
          {/* Subtotal */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">
              Subtotal
            </span>

            <span className="text-sm text-[var(--ink)]">
              {currency} {subtotal.toFixed(2)}
            </span>
          </div>

          {/* Discount */}
          {discount > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--teal)]">
                Build Your Box Discount
              </span>

              <span className="text-sm font-medium text-[var(--teal)]">
                -{currency} {discount.toFixed(2)}
              </span>
            </div>
          )}

          {/* Total */}
          <div className="flex items-center justify-between border-t pt-4">
            <span className="text-sm text-[var(--muted)]">
              Total
            </span>

            <span className="font-serif text-3xl text-[var(--ink)]">
              {currency} {total.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Savings message */}
        {discount > 0 && (
          <div className="mt-4 bg-[var(--teal)]/10 px-4 py-3 text-sm font-medium text-[var(--teal)]">
            🎉 You saved {currency} {discount.toFixed(2)} on this order.
          </div>
        )}

        {/* Checkout */}
        <a
          href={cart.checkoutUrl}
          className="mt-6 block w-full bg-[var(--teal)] px-6 py-4 text-center font-semibold text-white hover:bg-[#114b49]"
        >
          Proceed to Checkout
        </a>
      </>
    );
  })()}
</div>
        </div>
      </div>
    </main>
  );
}