import Link from "next/link";
import StoreHeader from "@/components/StoreHeader";
import { cookies } from "next/dist/server/request/cookies";
import { redirect } from "next/dist/client/components/navigation";


type OrderDetailsPageProps = {
  params: Promise<{
    id: string;
  }>;
};
type Order = {
  id: string;
  name: string;
  number: number;
  processedAt: string;
  currencyCode: string;
  financialStatus: string | null;
  fulfillmentStatus: string | null;

  totalPrice: {
    amount: string;
    currencyCode: string;
  };
  subtotal: {
  amount: string;
  currencyCode: string;
} | null;

totalShipping: {
  amount: string;
  currencyCode: string;
} | null;

totalTax: {
  amount: string;
  currencyCode: string;
} | null;

totalRefunded: {
  amount: string;
  currencyCode: string;
} | null;

shippingAddress: {
  firstName: string | null;
  lastName: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  province: string | null;
  zip: string | null;
  country: string | null;
  phoneNumber: string | null;
} | null;

billingAddress: {
  firstName: string | null;
  lastName: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  province: string | null;
  zip: string | null;
  country: string | null;
} | null;

  lineItems: {
    nodes: {
      name: string;
      quantity: number;
      variantTitle: string | null;

      currentTotalPrice: {
        amount: string;
        currencyCode: string;
      } | null;

      image: {
        url: string;
        altText: string | null;
      } | null;
    }[];
  };
};

export default async function OrderDetailsPage({
  params,
}: OrderDetailsPageProps) {
  const { id } = await params;

//   const orderId = decodeURIComponent(id);
const orderId = `gid://shopify/Order/${id}`;
  const cookieStore = await cookies();

const accessToken = cookieStore.get(
  "shopify_customer_access_token"
)?.value;

if (!accessToken) {
    redirect("/account");
}
const storeDomain = process.env.SHOPIFY_STORE_DOMAIN!;

const discoveryResponse = await fetch(
  `https://${storeDomain}/.well-known/customer-account-api`,
  {
    cache: "no-store",
  }
);

if (!discoveryResponse.ok) {
  throw new Error("Unable to discover Shopify Customer API");
}

const config = await discoveryResponse.json();

// const query = `
//   query OrderDetails($id: ID!) {
//     customer {
//       orders(id: $id) {
//         nodes {
//           id
//           name
//           number
//           processedAt
//           currencyCode
//           financialStatus
//           fulfillmentStatus

//           totalPrice {
//             amount
//             currencyCode
//           }
//            subtotal {
//   amount
//   currencyCode
// }

// totalShipping {
//   amount
//   currencyCode
// }

// totalTax {
//   amount
//   currencyCode
// }

// totalRefunded {
//   amount
//   currencyCode
// }

// shippingAddress {
//   firstName
//   lastName
//   address1
//   address2
//   city
//   province
//   zip
//   country
//   phoneNumber
// }

// billingAddress {
//   firstName
//   lastName
//   address1
//   address2
//   city
//   province
//   zip
//   country
// } 

//           lineItems(first: 50) {
//             nodes {
//               name
//               quantity
//               variantTitle

//               currentTotalPrice {
//                 amount
//                 currencyCode
//               }

//               image {
//                 url
//                 altText
//               }
//             }
//           }
//         }
//       }
//     }
//   }
// `;
const query = `
  query OrderDetails($id: ID!) {
    order(id: $id) {
      id
      name
      number
      processedAt
      currencyCode
      financialStatus
      fulfillmentStatus

      totalPrice {
        amount
        currencyCode
      }

      subtotal {
        amount
        currencyCode
      }

      totalShipping {
        amount
        currencyCode
      }

      totalTax {
        amount
        currencyCode
      }

      totalRefunded {
        amount
        currencyCode
      }

      shippingAddress {
        firstName
        lastName
        address1
        address2
        city
        province
        zip
        country
        phoneNumber
      }

      billingAddress {
        firstName
        lastName
        address1
        address2
        city
        province
        zip
        country
      }

      lineItems(first: 50) {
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
  }
`;

const response = await fetch(config.graphql_api, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: accessToken,
  },
  body: JSON.stringify({
    query,
    variables: {
      id: orderId,
    },
  }),
  cache: "no-store",
});

const result = await response.json();

if (!response.ok || result.errors) {
  console.error("Shopify Order Details API error:", result);

  throw new Error("Shopify Customer API request failed");
}

// const order: Order | undefined =
//   result.data?.customer?.orders?.nodes?.find(
//     (item: Order) => item.id === orderId
//   );
const order: Order | undefined =
  result.data?.order;
if (!order) {
  throw new Error("Order not found");
}
  return (
    <main className="min-h-screen bg-[var(--background)]">
      <StoreHeader />

      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
        <div className="max-w-4xl">
          <Link
            href="/account/orders"
            className="text-sm text-[var(--muted)] hover:text-[var(--ink)]"
          >
            ← Back to Orders
          </Link>
          <div className="mt-6 flex flex-wrap gap-3">
  <a
    href={`/api/customer/orders/${id}/receipt`}
    className="inline-flex border border-[var(--line)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
  >
    Download Receipt
  </a>

  {/* <button
    type="button"
    onClick={() => window.print()}
    className="inline-flex border border-[var(--line)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
  >
    Print Receipt
  </button> */}
</div>

          <p className="mt-12 text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
            Order
          </p>

          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[var(--ink)]">
            Order Details
          </h1>

          {/* <div className="mt-10 border border-[var(--line)] bg-white p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              Shopify Order ID
            </p>

            <p className="mt-2 break-all text-sm text-[var(--ink)]">
              {orderId}
            </p>
          </div> */}
          <div className="mt-10 border border-[var(--line)] bg-white">

  {/* Order Header */}
  <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[var(--line)] px-6 py-6">

    <div>
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
        Order
      </p>

      <h2 className="mt-2 text-2xl font-semibold text-[var(--ink)]">
        {order.name}
      </h2>

      <p className="mt-2 text-sm text-[var(--muted)]">
        Ordered on{" "}
        {new Date(order.processedAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </p>
    </div>

    <div className="text-right">
      <p className="text-xl font-semibold text-[var(--ink)]">
        {new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: order.totalPrice.currencyCode,
        }).format(Number(order.totalPrice.amount))}
      </p>

      <p className="mt-2 text-sm text-[var(--muted)]">
        {order.fulfillmentStatus || "Unfulfilled"}
      </p>
    </div>

  </div>


  {/* Products */}
  <div className="divide-y divide-[var(--line)]">

    {order.lineItems.nodes.map((item, index) => (

      <div
        key={`${item.name}-${index}`}
        className="flex flex-wrap items-center gap-5 px-6 py-6"
      >

        {/* Product Image */}
        <div className="h-24 w-24 shrink-0 overflow-hidden bg-[var(--background)]">

          {item.image?.url ? (
            <img
              src={item.image.url}
              alt={item.image.altText || item.name}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-[var(--muted)]">
              No image
            </div>
          )}

        </div>


        {/* Product Information */}
        <div className="min-w-0 flex-1">

          <h3 className="font-medium text-[var(--ink)]">
            {item.name}
          </h3>

          {item.variantTitle && (
            <p className="mt-1 text-sm text-[var(--muted)]">
              {item.variantTitle}
            </p>
          )}

          <p className="mt-2 text-sm text-[var(--muted)]">
            Qty: {item.quantity}
          </p>

        </div>


        {/* Product Price */}
        <div className="text-right">

          {item.currentTotalPrice ? (
            <p className="font-medium text-[var(--ink)]">
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: item.currentTotalPrice.currencyCode,
              }).format(Number(item.currentTotalPrice.amount))}
            </p>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Price unavailable
            </p>
          )}

        </div>

      </div>

    ))}

  </div>


  {/* Order Status */}
  <div className="flex flex-wrap gap-3 border-t border-[var(--line)] px-6 py-5">

    <span className="border border-[var(--line)] px-4 py-2 text-sm">
      Payment: {order.financialStatus || "Unknown"}
    </span>

    <span className="border border-[var(--line)] px-4 py-2 text-sm">
      {order.fulfillmentStatus || "Unfulfilled"}
    </span>

  </div>
  {/* Price Summary */}
<div className="border-t border-[var(--line)] px-6 py-6">
  <h3 className="text-lg font-semibold text-[var(--ink)]">
    Order Summary
  </h3>

  <div className="mt-5 space-y-3 text-sm">

    {order.subtotal && (
      <div className="flex justify-between gap-4">
        <span className="text-[var(--muted)]">
          Subtotal
        </span>

        <span className="text-[var(--ink)]">
          {new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: order.subtotal.currencyCode,
          }).format(Number(order.subtotal.amount))}
        </span>
      </div>
    )}

    {order.totalShipping && (
      <div className="flex justify-between gap-4">
        <span className="text-[var(--muted)]">
          Shipping
        </span>

        <span className="text-[var(--ink)]">
          {new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: order.totalShipping.currencyCode,
          }).format(Number(order.totalShipping.amount))}
        </span>
      </div>
    )}

    {order.totalTax && (
      <div className="flex justify-between gap-4">
        <span className="text-[var(--muted)]">
          Tax
        </span>

        <span className="text-[var(--ink)]">
          {new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: order.totalTax.currencyCode,
          }).format(Number(order.totalTax.amount))}
        </span>
      </div>
    )}

    <div className="flex justify-between gap-4 border-t border-[var(--line)] pt-4 text-base font-semibold">
      <span>Total</span>

      <span>
        {new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: order.totalPrice.currencyCode,
        }).format(Number(order.totalPrice.amount))}
      </span>
    </div>
    {/* Addresses */}
<div className="grid gap-6 border-t border-[var(--line)] px-6 py-6 sm:grid-cols-2">

  {/* Shipping Address */}
  <div>
    <h3 className="text-lg font-semibold text-[var(--ink)]">
      Shipping Address
    </h3>

    {order.shippingAddress ? (
      <div className="mt-4 space-y-1 text-sm text-[var(--muted)]">
        <p className="font-medium text-[var(--ink)]">
          {order.shippingAddress.firstName}{" "}
          {order.shippingAddress.lastName}
        </p>

        {order.shippingAddress.address1 && (
          <p>{order.shippingAddress.address1}</p>
        )}

        {order.shippingAddress.address2 && (
          <p>{order.shippingAddress.address2}</p>
        )}

        <p>
          {order.shippingAddress.city}
          {order.shippingAddress.province &&
            `, ${order.shippingAddress.province}`}
        </p>

        <p>
          {order.shippingAddress.zip}
        </p>

        <p>
          {order.shippingAddress.country}
        </p>

        {order.shippingAddress.phoneNumber && (
          <p className="pt-2">
            {order.shippingAddress.phoneNumber}
          </p>
        )}
      </div>
    ) : (
      <p className="mt-4 text-sm text-[var(--muted)]">
        No shipping address available.
      </p>
    )}
  </div>


  {/* Billing Address */}
  <div>
    <h3 className="text-lg font-semibold text-[var(--ink)]">
      Billing Address
    </h3>

    {order.billingAddress ? (
      <div className="mt-4 space-y-1 text-sm text-[var(--muted)]">
        <p className="font-medium text-[var(--ink)]">
          {order.billingAddress.firstName}{" "}
          {order.billingAddress.lastName}
        </p>

        {order.billingAddress.address1 && (
          <p>{order.billingAddress.address1}</p>
        )}

        {order.billingAddress.address2 && (
          <p>{order.billingAddress.address2}</p>
        )}

        <p>
          {order.billingAddress.city}
          {order.billingAddress.province &&
            `, ${order.billingAddress.province}`}
        </p>

        <p>
          {order.billingAddress.zip}
        </p>

        <p>
          {order.billingAddress.country}
        </p>
      </div>
    ) : (
      <p className="mt-4 text-sm text-[var(--muted)]">
        No billing address available.
      </p>
    )}
  </div>

</div>

  </div>
</div>

</div>
        </div>
      </div>
    </main>
  );
}