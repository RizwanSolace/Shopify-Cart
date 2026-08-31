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
export async function PATCH(request: Request) {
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

    const body = await request.json();

    const firstName =
      typeof body.firstName === "string"
        ? body.firstName.trim()
        : "";

    const lastName =
      typeof body.lastName === "string"
        ? body.lastName.trim()
        : "";

    if (!firstName && !lastName) {
      return NextResponse.json(
        {
          error:
            "Please enter at least a first name or last name.",
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // 1. Discover Customer Account API endpoint
    // --------------------------------------------------

    const discoveryUrl =
      `https://${SHOPIFY_STORE_DOMAIN}/.well-known/customer-account-api`;

    const discoveryResponse = await fetch(
      discoveryUrl,
      {
        cache: "no-store",
      }
    );

    const discoveryText =
      await discoveryResponse.text();

    if (!discoveryResponse.ok) {
      console.error(
        "CUSTOMER API DISCOVERY ERROR:",
        discoveryText
      );

      return NextResponse.json(
        {
          error:
            "Customer API discovery failed.",
        },
        { status: 502 }
      );
    }

    let apiConfig;

    try {
      apiConfig =
        JSON.parse(discoveryText);
    } catch {
      return NextResponse.json(
        {
          error:
            "Shopify Customer API discovery returned non-JSON response.",
        },
        { status: 502 }
      );
    }

    const graphqlEndpoint =
      apiConfig.graphql_api;

    if (!graphqlEndpoint) {
      return NextResponse.json(
        {
          error:
            "Shopify Customer API endpoint was not returned.",
        },
        { status: 502 }
      );
    }

    // --------------------------------------------------
    // 2. Update authenticated customer
    // --------------------------------------------------

    const response = await fetch(
      graphqlEndpoint,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",

          Authorization:
            accessToken,
        },

        body: JSON.stringify({
          operationName:
            "CustomerUpdate",

          query: `
            mutation CustomerUpdate(
              $input: CustomerUpdateInput!
            ) {
              customerUpdate(
                input: $input
              ) {
                customer {
                  id
                  firstName
                  lastName
                  emailAddress {
                    emailAddress
                  }
                }

                userErrors {
                  field
                  message
                  code
                }
              }
            }
          `,

          variables: {
            input: {
              firstName,
              lastName,
            },
          },
        }),

        cache: "no-store",
      }
    );

    const responseText =
      await response.text();

    console.log(
      "CUSTOMER UPDATE STATUS:",
      response.status
    );

    console.log(
      "CUSTOMER UPDATE RESPONSE:",
      responseText
    );

    let result;

    try {
      result =
        JSON.parse(responseText);
    } catch {
      return NextResponse.json(
        {
          error:
            "Shopify Customer API returned a non-JSON response.",
          responsePreview:
            responseText.slice(0, 500),
        },
        { status: 502 }
      );
    }

    // --------------------------------------------------
    // 3. Handle GraphQL errors
    // --------------------------------------------------

    if (
      !response.ok ||
      result.errors
    ) {
      console.error(
        "CUSTOMER UPDATE GRAPHQL ERROR:",
        result
      );

      return NextResponse.json(
        {
          error:
            "Shopify could not update your profile.",
          details:
            result.errors,
        },
        { status: 400 }
      );
    }

    const update =
      result.data?.customerUpdate;

    // --------------------------------------------------
    // 4. Handle Shopify user errors
    // --------------------------------------------------

    if (
      update?.userErrors?.length
    ) {
      console.error(
        "CUSTOMER UPDATE USER ERRORS:",
        update.userErrors
      );

      const message =
        update.userErrors
          .map(
            (error: {
              message: string;
            }) => error.message
          )
          .join(", ");

      return NextResponse.json(
        {
          error: message,
          details:
            update.userErrors,
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // 5. Verify updated customer
    // --------------------------------------------------

    if (!update?.customer) {
      return NextResponse.json(
        {
          error:
            "Shopify did not return the updated customer.",
        },
        { status: 500 }
      );
    }

    console.log(
      "CUSTOMER PROFILE UPDATED:",
      update.customer
    );

    return NextResponse.json({
      success: true,
      customer: update.customer,
    });

  } catch (error) {
    console.error(
      "CUSTOMER PROFILE UPDATE ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to update customer profile.",
      },
      { status: 500 }
    );
  }
}