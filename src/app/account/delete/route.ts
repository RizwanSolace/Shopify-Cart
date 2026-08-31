import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_VERSION = "2026-07";

async function getAdminAccessToken() {
  const storeDomain =
    process.env.SHOPIFY_STORE_DOMAIN;

  const clientId =
    process.env.SHOPIFY_CLIENT_ID;

  const clientSecret =
    process.env.SHOPIFY_CLIENT_SECRET;

  if (!storeDomain) {
    throw new Error(
      "SHOPIFY_STORE_DOMAIN is not configured."
    );
  }

  if (!clientId) {
    throw new Error(
      "SHOPIFY_CLIENT_ID is not configured."
    );
  }

  if (!clientSecret) {
    throw new Error(
      "SHOPIFY_CLIENT_SECRET is not configured."
    );
  }

  console.log("ADMIN TOKEN REQUEST");
  console.log("STORE DOMAIN:", storeDomain);
  console.log("CLIENT ID:", clientId);
  console.log(
    "CLIENT SECRET EXISTS:",
    !!clientSecret
  );

  const tokenResponse = await fetch(
    `https://${storeDomain}/admin/oauth/access_token`,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded",
      },

      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),

      cache: "no-store",
    }
  );
  console.log(
    "ADMIN TOKEN STATUS:",
    tokenResponse.status
  );

  console.log(
    "ADMIN TOKEN CONTENT TYPE:",
    tokenResponse.headers.get("content-type")
  );

  // const tokenData =
  //   await tokenResponse.json();
  //   const rawBody =
  //   await tokenResponse.text();
 
  //    console.log(
  //   "ADMIN TOKEN RAW RESPONSE:",
  //   rawBody.slice(0, 1000)
  // );

 


  // if (!tokenResponse.ok) {
  //   console.error(
  //     "SHOPIFY ADMIN TOKEN ERROR:",
  //     tokenData
  //   );

  //   throw new Error(
  //     "Unable to authenticate with Shopify Admin API."
  //   );
  // }

  // if (!tokenData.access_token) {
  //   throw new Error(
  //     "Shopify did not return an Admin access token."
  //   );
  // }

  // return tokenData.access_token as string;
  const rawBody = await tokenResponse.text();

console.log(
  "ADMIN TOKEN RAW RESPONSE:",
  rawBody.slice(0, 1000)
);

let tokenData: any;

try {
  tokenData = JSON.parse(rawBody);
} catch {
  console.error(
    "SHOPIFY ADMIN TOKEN RETURNED NON-JSON:",
    rawBody.slice(0, 1000)
  );

  throw new Error(
    `Shopify Admin token endpoint returned ${tokenResponse.status} with a non-JSON response.`
  );
}

if (!tokenResponse.ok) {
  console.error(
    "SHOPIFY ADMIN TOKEN ERROR:",
    tokenData
  );

  throw new Error(
    tokenData?.error_description ||
      tokenData?.error ||
      "Unable to authenticate with Shopify Admin API."
  );
}

if (!tokenData.access_token) {
  throw new Error(
    "Shopify did not return an Admin access token."
  );
}

return tokenData.access_token as string;
}

export async function POST() {
  try {
    const cookieStore = await cookies();

    /*
     * --------------------------------------------------
     * 1. Get the logged-in customer's access token
     * --------------------------------------------------
     */

    const customerAccessToken =
      cookieStore.get(
        "shopify_customer_access_token"
      )?.value;

    if (!customerAccessToken) {
      return NextResponse.json(
        {
          error:
            "You must be signed in.",
        },
        {
          status: 401,
        }
      );
    }

    const storeDomain =
      process.env.SHOPIFY_STORE_DOMAIN;

    if (!storeDomain) {
      return NextResponse.json(
        {
          error:
            "Shopify store domain is not configured.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * --------------------------------------------------
     * 2. Discover Customer Account API
     * --------------------------------------------------
     */
    
  
    const discoveryResponse =
      await fetch(
        `https://${storeDomain}/.well-known/customer-account-api`,
        {
          cache: "no-store",
        }
      );
      

    if (!discoveryResponse.ok) {
      return NextResponse.json(
        {
          error:
            "Could not discover Shopify Customer Account API.",
        },
        {
          status: 500,
        }
      );
    }

    const config =
      await discoveryResponse.json();

    /*
     * --------------------------------------------------
     * 3. Identify the authenticated customer
     * --------------------------------------------------
     */

    const customerResponse =
      await fetch(
        config.graphql_api,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              customerAccessToken,
          },

          body: JSON.stringify({
            query: `
              query {
                customer {
                  id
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

    const customerResult =
      await customerResponse.json();

    if (
      !customerResponse.ok ||
      customerResult.errors ||
      !customerResult.data?.customer
    ) {
      console.error(
        "CUSTOMER API ERROR:",
        customerResult
      );

      return NextResponse.json(
        {
          error:
            "Could not verify your customer account.",
        },
        {
          status: 401,
        }
      );
    }

    const customer =
      customerResult.data.customer;

    const customerId =
      customer.id;

    console.log(
      "AUTHENTICATED CUSTOMER:",
      customerId
    );

    /*
     * --------------------------------------------------
     * 4. Get Admin API access token
     * --------------------------------------------------
     */

    const adminAccessToken =
      await getAdminAccessToken();

    /*
     * --------------------------------------------------
     * 5. Delete customer through Admin API
     * --------------------------------------------------
     */

    const adminGraphqlUrl =
      `https://${storeDomain}/admin/api/${API_VERSION}/graphql.json`;

    const deleteResponse =
      await fetch(
        adminGraphqlUrl,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            "X-Shopify-Access-Token":
              adminAccessToken,
          },

          body: JSON.stringify({
            query: `
              mutation customerDelete(
                $id: ID!
              ) {
                customerDelete(
                  input: {
                    id: $id
                  }
                ) {
                  deletedCustomerId

                  userErrors {
                    field
                    message
                  }
                }
              }
            `,

            variables: {
              id: customerId,
            },
          }),

          cache: "no-store",
        }
      );

    const deleteResult =
      await deleteResponse.json();

    console.log(
      "SHOPIFY CUSTOMER DELETE RESULT:",
      JSON.stringify(
        deleteResult,
        null,
        2
      )
    );

    /*
     * --------------------------------------------------
     * 6. Handle Admin API errors
     * --------------------------------------------------
     */

    if (
      !deleteResponse.ok ||
      deleteResult.errors
    ) {
      console.error(
        "SHOPIFY ADMIN API ERROR:",
        deleteResult
      );

      return NextResponse.json(
        {
          error:
            "Shopify could not delete your account.",
        },
        {
          status: 500,
        }
      );
    }

    const deletion =
      deleteResult.data?.customerDelete;

    if (
      deletion?.userErrors?.length
    ) {
      const message =
        deletion.userErrors
          .map(
            (error: {
              message: string;
            }) => error.message
          )
          .join(", ");

      console.error(
        "CUSTOMER DELETE USER ERRORS:",
        deletion.userErrors
      );

      return NextResponse.json(
        {
          error: message,
        },
        {
          status: 400,
        }
      );
    }

    if (
      !deletion?.deletedCustomerId
    ) {
      return NextResponse.json(
        {
          error:
            "Shopify did not confirm account deletion.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * --------------------------------------------------
     * 7. Clear local customer authentication
     * --------------------------------------------------
     */

    const response =
      NextResponse.json({
        success: true,
        message:
          "Your account has been deleted.",
      });

    response.cookies.delete(
      "shopify_customer_access_token"
    );

    response.cookies.delete(
      "shopify_customer_id_token"
    );

    response.cookies.delete(
      "shopify_customer_refresh_token"
    );

    response.cookies.delete(
      "shopify_oauth_state"
    );

    response.cookies.delete(
      "shopify_code_verifier"
    );

    response.cookies.delete(
      "shopify_oauth_nonce"
    );

    console.log(
      "CUSTOMER ACCOUNT DELETED:",
      deletion.deletedCustomerId
    );

    return response;

  } catch (error) {
    console.error(
      "ACCOUNT DELETE ROUTE ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Something went wrong while deleting your account.",
      },
      {
        status: 500,
      }
    );
  }
}