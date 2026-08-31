// import Link from "next/link";
// import { cookies } from "next/headers";
// import StoreHeader from "@/components/StoreHeader";

// export default async function AccountPage() {
//   const isSignedIn = Boolean(
//     (await cookies()).get("shopify_customer_access_token")?.value
//   );
//    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

//   return (
//     <main className="min-h-screen bg-[var(--background)]">
//       <StoreHeader />
//       <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
//         <div className="max-w-2xl">
//         <p className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
//           Account
//         </p>

//         <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[var(--ink)]">
//           My Account
//         </h1>

//         <p className="mt-4 text-[var(--muted)]">
//           {isSignedIn
//             ? "You are signed in to your Shopify customer account."
//             : "Sign in to view your orders and account information."}
//         </p>

//         {!isSignedIn && (
//           <Link 
//             href={`${appUrl}/api/customer/login`}
//             className="mt-8 inline-flex bg-[var(--coral)] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
//           >
//             Sign in with Shopify
//           </Link>
//         )}
//         {isSignedIn && (
//           <p className="mt-8 inline-flex border border-[var(--line)] px-6 py-3 text-sm font-semibold text-[var(--ink)]">
//             Shopify account connected
//           </p>
//         )}
//         </div>
//       </div>
//     </main>
//   );
// } 
import Link from "next/link";
import { cookies } from "next/headers";
import StoreHeader from "@/components/StoreHeader";
import EditProfileSection from "@/components/EditProfileSection";
import DeleteAccountSection from "@/components/DeleteAccountSection";

type Customer = {
  firstName: string | null;
  lastName: string | null;
  emailAddress: {
    emailAddress: string;
  };
};

export default async function AccountPage() {
  const cookieStore = await cookies();

  const accessToken = cookieStore.get(
    "shopify_customer_access_token"
  )?.value;
  console.log("CUSTOMER TOKEN EXISTS:", !!accessToken);
console.log(
  "CUSTOMER TOKEN LENGTH:",
  accessToken?.length
);
console.log(
  "TOKEN PREFIX:",
  accessToken?.slice(0, 20)
);
console.log("TOKEN LENGTH:", accessToken?.length);


  let customer: Customer | null = null;
  let isSignedIn = false;

  if (accessToken) {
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

      if (discoveryResponse.ok) {
        const config = await discoveryResponse.json();

        const response = await fetch(
          config.graphql_api,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: accessToken,
            },
            body: JSON.stringify({
              query: `
                query {
                  customer {
                    firstName
                    lastName
                    emailAddress {
                      emailAddress
                    }
                  }
                }
              `,
            }),
            cache: "no-store",
          }
        );

        const result = await response.json();
        console.log("========== CUSTOMER ACCOUNT API ==========");
console.log("GRAPHQL URL:", config.graphql_api);
console.log("FIRST NAME:", customer?.firstName);
console.log("LAST NAME:", customer?.lastName);
console.log("API STATUS:", response.status);
console.log("API OK:", response.ok);
console.log("HAS ACCESS TOKEN:", !!accessToken);
console.log(
  "CUSTOMER API RESULT:",
  JSON.stringify(result, null, 2)
);
console.log("==========================================");

        if (result.data?.customer) {
          customer = result.data.customer;
          isSignedIn = true;
        }
      }
    } catch (error) {
      console.error(
        "Failed to load customer profile:",
        error
      );
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)]">
      <StoreHeader />

      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
        <div className="max-w-3xl">

          <p className="text-sm font-medium uppercase tracking-wider text-[var(--muted)]">
            Account
          </p>

          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-[var(--ink)]">
            My Account
          </h1>

          {!isSignedIn ? (
            <>
              <p className="mt-4 text-[var(--muted)]">
                Sign in to view your orders and account
                information.
              </p>

              <a
                href="/api/customer/login"
                className="mt-8 inline-flex bg-[var(--coral)] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Sign in with Shopify
              </a>
            </>
          ) : (
            <>
              <p className="mt-4 text-[var(--muted)]">
                Welcome back to your Shopify customer
                account.
              </p>

              {/* Customer Profile */}
              <div className="mt-10 border border-[var(--line)] bg-white">
                <div className="border-b border-[var(--line)] px-6 py-5">
                  <h2 className="text-lg font-semibold text-[var(--ink)]">
                    Account Details
                  </h2>
                </div>

                <div className="space-y-6 px-6 py-6">

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                      Name
                    </p>

                    <p className="mt-2 text-base text-[var(--ink)]">
                      {customer?.firstName}{" "}
                      {customer?.lastName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                      Email
                    </p>

                    <p className="mt-2 text-base text-[var(--ink)]">
                      {
                        customer?.emailAddress
                          ?.emailAddress
                      }
                    </p>
                  </div>
                  <EditProfileSection
  firstName={customer?.firstName ?? ""}
  lastName={customer?.lastName ?? ""}
/>

                </div>
              </div>

              {/* Account Actions */}
              <div className="mt-8 flex flex-wrap gap-4">

                <Link
                  href="/account/orders"
                  className="inline-flex border border-[var(--line)] px-6 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                >
                  View Orders
                </Link>

                <a
                  href="/api/customer/logout"
                  className="inline-flex border border-[var(--line)] px-6 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                >
                  Logout
                </a>

              </div>
            </>
          )}
  {isSignedIn && <DeleteAccountSection />}           
       
        </div>
       
      </div>
    </main>
  );
}