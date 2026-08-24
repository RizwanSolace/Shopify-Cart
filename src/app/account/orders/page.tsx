import Link from "next/link";
import { cookies } from "next/headers";
import StoreHeader from "@/components/StoreHeader";

type Order = {
  id: string;
  name: string;
  number: number;
  processedAt: string;
  currencyCode: string;
  totalPrice: {
    amount: string;
    currencyCode: string;
  };
  financialStatus: string | null;
  fulfillmentStatus: string;
    lineItems: {
    nodes: {
      name: string;
      quantity: number;
      variantTitle: string | null;
     currentTotalPrice: {
        amount: string;
        currencyCode: string;
      };
      image: {
        url: string;
        altText: string | null;
      } | null;
    }[];
  };
};

export default async function OrdersPage() {
  const cookieStore = await cookies();

  const accessToken = cookieStore.get(
    "shopify_customer_access_token"
  )?.value;

  if (!accessToken) {
    return (
      <main className="min-h-screen bg-[var(--background)]">
        <StoreHeader />

        <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
              Account
            </p>

            <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[var(--ink)]">
              Orders
            </h1>

            <p className="mt-4 text-[var(--muted)]">
              Please sign in to view your orders.
            </p>

            <a
              href="/api/customer/login"
              className="mt-8 inline-flex bg-[var(--coral)] px-6 py-3 text-sm font-semibold text-white"
            >
              Sign in with Shopify
            </a>
          </div>
        </div>
      </main>
    );
  }

  let orders: Order[] = [];
  let errorMessage = "";

  try {
    const storeDomain =
      process.env.SHOPIFY_STORE_DOMAIN!;

    // Discover Shopify Customer Account API
    const discoveryResponse = await fetch(
      `https://${storeDomain}/.well-known/customer-account-api`,
      {
        cache: "no-store",
      }
    );

    if (!discoveryResponse.ok) {
      throw new Error(
        "Unable to discover Shopify Customer Account API"
      );
    }

    const config = await discoveryResponse.json();

    const graphqlEndpoint = config.graphql_api;

    if (!graphqlEndpoint) {
      throw new Error(
        "Shopify GraphQL endpoint was not returned"
      );
    }

const query = `
  query CustomerOrders {
    customer {
      orders(first: 20, reverse: true) {
        nodes {
          id
          name
          number
          processedAt
          currencyCode

          totalPrice {
            amount
            currencyCode
          }

          financialStatus
          fulfillmentStatus

          lineItems(first: 20) {
            nodes {
              name
              quantity
              variantTitle

             currentTotalPrice {
                amount
                currencyCode
              }

              image {
                url
                altText
              }
            }
          }
        }

        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

    const response = await fetch(
      graphqlEndpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: accessToken,
        },
        body: JSON.stringify({
          operationName: "CustomerOrders",
          query,
        }),
        cache: "no-store",
      }
    );

    const responseText = await response.text();

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error(
        "Shopify Customer API returned a non-JSON response"
      );
    }

    if (!response.ok) {
      console.error(
        "Shopify Orders API error:",
        result
      );

      throw new Error(
        "Shopify Customer API request failed"
      );
    }

    if (result.errors) {
      console.error(
        "Shopify Orders GraphQL errors:",
        result.errors
      );

      throw new Error(
        result.errors[0]?.message ||
          "Unable to load orders"
      );
    }

    orders =
      result.data?.customer?.orders?.nodes || [];

  } catch (error) {
    console.error(
      "ORDERS PAGE ERROR:",
      error
    );

    errorMessage =
      error instanceof Error
        ? error.message
        : "Unable to load orders";
  }

  return (
    <main className="min-h-screen bg-[var(--background)]">
      <StoreHeader />

      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
        <div className="max-w-4xl">

          <Link
            href="/account"
            className="text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            ← Back to Account
          </Link>

          <p className="mt-10 text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
            Account
          </p>

          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[var(--ink)]">
            My Orders
          </h1>

          <p className="mt-4 text-[var(--muted)]">
            View your order history and purchase details.
          </p>

          {errorMessage ? (
            <div className="mt-10 border border-red-200 bg-red-50 p-6">
              <p className="font-semibold text-red-800">
                Unable to load orders
              </p>

              <p className="mt-2 text-sm text-red-700">
                {errorMessage}
              </p>
            </div>
          ) : orders.length === 0 ? (
            <div className="mt-10 border border-[var(--line)] bg-white p-10 text-center">
              <h2 className="text-xl font-semibold text-[var(--ink)]">
                No orders yet
              </h2>

              <p className="mt-3 text-[var(--muted)]">
                When you place an order, it will appear here.
              </p>

              <Link
                href="/"
                className="mt-6 inline-flex bg-[var(--coral)] px-6 py-3 text-sm font-semibold text-white"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="mt-10 space-y-4">

              {orders.map((order) => {
                const orderDate =
                  new Date(
                    order.processedAt
                  ).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  });

                const total = new Intl.NumberFormat(
                  "en-IN",
                  {
                    style: "currency",
                    currency:
                      order.currencyCode,
                  }
                ).format(
                  Number(
                    order.totalPrice.amount
                  )
                );

                return (
                  <div
                    key={order.id}
                    className="border border-[var(--line)] bg-white"
                  >
                    <div className="flex flex-col gap-5 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">

                      <div>
                        {/* <p className="text-lg font-semibold text-[var(--ink)]">
                          {order.name}
                        </p> */}
                        <Link
//   href={`/account/orders/${encodeURIComponent(order.id)}`}
href={`/account/orders/${order.id.split("/").pop()}`}
  className="text-lg font-semibold text-[var(--ink)] hover:underline"
>
  {order.name}
</Link>

                        <p className="mt-1 text-sm text-[var(--muted)]">
                          Ordered on {orderDate}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-lg font-semibold text-[var(--ink)]">
                          {total}
                        </p>

                        <p className="mt-1 text-sm capitalize text-[var(--muted)]">
                          {formatStatus(
                            order.fulfillmentStatus
                          )}
                        </p>
                      </div>

                    </div>
                    <div className="border-t border-[var(--line)] px-6 py-5">
  <div className="space-y-4">
    {order.lineItems.nodes.map((item, index) => (
      <div
        key={`${order.id}-${index}`}
        className="flex items-center gap-4"
      >
        {item.image ? (
          <img
            src={item.image.url}
            alt={item.image.altText || item.name}
            className="h-16 w-16 object-cover"
          />
        ) : (
          <div className="h-16 w-16 bg-[var(--background)]" />
        )}

        <div className="flex-1">
          <p className="font-medium text-[var(--ink)]">
            {item.name}
          </p>

          {item.variantTitle && (
            <p className="mt-1 text-sm text-[var(--muted)]">
              {item.variantTitle}
            </p>
          )}

          <p className="mt-1 text-sm text-[var(--muted)]">
            Qty: {item.quantity}
          </p>
        </div>

        <p className="font-medium text-[var(--ink)]">
            {item.currentTotalPrice?.currencyCode && item.currentTotalPrice?.amount? 
          new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: item.currentTotalPrice?.currencyCode,
          }).format(
            Number(item.currentTotalPrice?.amount)
          ):"Price unavailable" }
        </p>
      </div>
    ))}
  </div>
</div>

                    <div className="flex flex-wrap gap-3 border-t border-[var(--line)] px-6 py-4">

                      {order.financialStatus && (

                        <span className="border border-[var(--line)] px-3 py-1 text-xs font-medium capitalize text-[var(--ink)]">
                          Payment:{" "}
                          {formatStatus(
                            order.financialStatus
                          )}
                        </span>
                      )}

                      <span className="border border-[var(--line)] px-3 py-1 text-xs font-medium capitalize text-[var(--ink)]">
                        {formatStatus(
                          order.fulfillmentStatus
                        )}
                      </span>

                    </div>
                  </div>
                );
              })}

            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function formatStatus(status: string) {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}