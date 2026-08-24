import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const SHOPIFY_STORE_DOMAIN =
  process.env.SHOPIFY_STORE_DOMAIN!;

const CUSTOMER_QUERY = `
  query {
    customer {
      firstName
      lastName
      emailAddress {
        emailAddress
      }
    }
  }
`;

export async function GET() {
  try {
    const cookieStore = await cookies();

    const accessToken = cookieStore.get(
      "shopify_customer_access_token"
    )?.value;

    if (!accessToken) {
      return NextResponse.json(
        {
          error: "Not authenticated",
        },
        { status: 401 }
      );
    }

    // --------------------------------------------------
    // 1. Discover Customer Account API endpoint
    // --------------------------------------------------

    const discoveryUrl =
      `https://${SHOPIFY_STORE_DOMAIN}/.well-known/customer-account-api`;

    console.log(
      "CUSTOMER API DISCOVERY URL:",
      discoveryUrl
    );

    const discoveryResponse = await fetch(
      discoveryUrl,
      {
        cache: "no-store",
      }
    );

    const discoveryText =
      await discoveryResponse.text();

    console.log(
      "DISCOVERY STATUS:",
      discoveryResponse.status
    );

    console.log(
      "DISCOVERY RESPONSE:",
      discoveryText
    );

    if (!discoveryResponse.ok) {
      throw new Error(
        `Customer API discovery failed: ${discoveryResponse.status} ${discoveryResponse.statusText}`
      );
    }

    let apiConfig;

    try {
      apiConfig = JSON.parse(discoveryText);
    } catch {
      throw new Error(
        "Shopify Customer API discovery returned non-JSON response"
      );
    }

    const graphqlEndpoint =
      apiConfig.graphql_api;

    if (!graphqlEndpoint) {
      throw new Error(
        "Shopify Customer API graphql_api endpoint was not returned"
      );
    }

    console.log(
      "CUSTOMER GRAPHQL ENDPOINT:",
      graphqlEndpoint
    );

    // --------------------------------------------------
    // 2. Call Customer Account GraphQL API
    // --------------------------------------------------

    const response = await fetch(
      graphqlEndpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",

          // IMPORTANT:
          // Shopify Customer Account API expects
          // the access token directly.
          Authorization: accessToken,
        },
        body: JSON.stringify({
          operationName: "GetCustomer",
          query: CUSTOMER_QUERY,
          variables: {},
        }),
        cache: "no-store",
      }
    );

    // Read as text FIRST so HTML responses don't
    // cause "Unexpected token <" errors.
    const responseText =
      await response.text();

    console.log(
      "CUSTOMER API STATUS:",
      response.status
    );

    console.log(
      "CUSTOMER API RESPONSE:",
      responseText
    );

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      return NextResponse.json(
        {
          error:
            "Shopify Customer API returned non-JSON response",
          status: response.status,
          contentType:
            response.headers.get("content-type"),
          responsePreview:
            responseText.slice(0, 500),
        },
        { status: 502 }
      );
    }

    // --------------------------------------------------
    // 3. Handle HTTP errors
    // --------------------------------------------------

    if (!response.ok) {
      console.error(
        "Shopify Customer API HTTP error:",
        result
      );

      return NextResponse.json(
        {
          error:
            "Shopify Customer API request failed",
          details: result,
        },
        { status: response.status }
      );
    }

    // --------------------------------------------------
    // 4. Handle GraphQL errors
    // --------------------------------------------------

    if (result.errors) {
      console.error(
        "Shopify GraphQL errors:",
        result.errors
      );

      return NextResponse.json(
        {
          error:
            "Shopify GraphQL request failed",
          details: result.errors,
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // 5. Return customer
    // --------------------------------------------------

    return NextResponse.json(
      result.data
    );

  } catch (error) {
    console.error(
      "CUSTOMER PROFILE ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Unable to load customer profile",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}