import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_VERSION = "2026-07";

class AdminAuthenticationError extends Error {}

async function getAdminAccessToken() {
  const storeDomain = process.env.SHOPIFY_STORE_DOMAIN?.trim();
  // Customer Account OAuth credentials cannot authenticate an Admin API app.
  const clientId = process.env.SHOPIFY_ADMIN_CLIENT_ID?.trim();
  const clientSecret = process.env.SHOPIFY_ADMIN_CLIENT_SECRET?.trim();

  if (!storeDomain || !clientId || !clientSecret) {
    throw new AdminAuthenticationError(
      "Configure SHOPIFY_STORE_DOMAIN, SHOPIFY_ADMIN_CLIENT_ID and " +
        "SHOPIFY_ADMIN_CLIENT_SECRET using the installed app's Dev Dashboard credentials."
    );
  }

  const tokenResponse = await fetch(
    `https://${storeDomain}/admin/oauth/access_token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
      cache: "no-store",
    }
  );

  // Never log the response body: successful responses contain the Admin token.
  const rawBody = await tokenResponse.text();
  let tokenData: {
    access_token?: unknown;
    error?: unknown;
    error_description?: unknown;
  } | null = null;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (parsed && typeof parsed === "object") {
      tokenData = parsed;
    }
  } catch {
    // Shopify can return an HTML OAuth error page instead of JSON.
  }

  if (!tokenResponse.ok) {
    // Only report recognized OAuth codes, never arbitrary response text or credentials.
    const knownErrors = [
      "application_cannot_be_found",
      "invalid_client",
      "invalid_request",
      "unauthorized_client",
      "unsupported_grant_type",
      "invalid_scope",
      "shop_not_permitted",
      "app_not_installed",
      "invalid_client_secret",
      "access_denied",
    ];
    const htmlError = rawBody.match(/<title>\s*\d+\s*-\s*Oauth error ([a-z_]+)\s*<\/title>/i)?.[1];
    const oauthError = knownErrors.find(
      (code) => code === tokenData?.error || code === htmlError
    ) ?? "unrecognized_oauth_error";
    // Preserve the diagnostic description only in the server error. Redact
    // credentials before truncation so a partial secret cannot reach the log.
    let description = typeof tokenData?.error_description === "string"
      ? tokenData.error_description
      : "Shopify did not provide a JSON error_description.";
    const sensitiveValues = [clientId, clientSecret, tokenData?.access_token];
    for (const value of sensitiveValues) {
      if (typeof value !== "string" || !value) continue;
      for (const variant of [value, encodeURIComponent(value)]) {
        description = description.split(variant).join("[REDACTED]");
      }
    }
    description = description
      .replace(/shp[a-z]{2}_[a-z0-9]+/gi, "[REDACTED]")
      .replace(/[\r\n\t]/g, " ")
      .slice(0, 500);
    if (
      tokenData?.error === "application_cannot_be_found" ||
      rawBody.includes("application_cannot_be_found")
    ) {
      throw new AdminAuthenticationError(
        "Shopify Admin OAuth: application_cannot_be_found. Verify " +
          "SHOPIFY_ADMIN_CLIENT_ID and SHOPIFY_ADMIN_CLIENT_SECRET are from " +
          "the same Dev Dashboard app installed on SHOPIFY_STORE_DOMAIN, " +
          "with the app and store in the same organization. " +
          "Do not use the Customer Account API client ID."
      );
    }
    throw new AdminAuthenticationError(
      `Shopify Admin token request failed (HTTP ${tokenResponse.status}, ${oauthError}). ` +
        `Shopify description: ${description}`
    );
  }

  if (
    typeof tokenData?.access_token !== "string" ||
    !tokenData.access_token.trim()
  ) {
    throw new AdminAuthenticationError(
      "Shopify did not return a valid Admin access token."
    );
  }

  return tokenData.access_token;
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
          error instanceof AdminAuthenticationError
            ? "Account deletion is temporarily unavailable. Please contact the store."
            : error instanceof Error
            ? error.message
            : "Something went wrong while deleting your account.",
      },
      {
        status: 500,
      }
    );
  }
}
