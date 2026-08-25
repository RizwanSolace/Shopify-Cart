import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const SHOPIFY_STORE_DOMAIN =
  process.env.SHOPIFY_STORE_DOMAIN!;

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();

    const idToken = cookieStore.get(
      "shopify_customer_id_token"
    )?.value;

    console.log("================================");
    console.log("========== SHOPIFY LOGOUT ==========");

    console.log(
      "HAS ID TOKEN:",
      !!idToken
    );

    if (!idToken) {
      console.log("No ID token found");

      const response = NextResponse.redirect(
        new URL("/account", request.url)
      );

      response.cookies.delete(
        "shopify_customer_access_token"
      );

      response.cookies.delete(
        "shopify_customer_refresh_token"
      );

      response.cookies.delete(
        "shopify_customer_id_token"
      );

      return response;
    }

    // Discover Shopify logout endpoint
    const discoveryResponse = await fetch(
      `https://${SHOPIFY_STORE_DOMAIN}/.well-known/openid-configuration`,
      {
        cache: "no-store",
      }
    );

    if (!discoveryResponse.ok) {
      throw new Error(
        `Shopify discovery failed: ${discoveryResponse.status}`
      );
    }

    const config = await discoveryResponse.json();

    console.log(
      "END SESSION ENDPOINT:",
      config.end_session_endpoint
    );

    if (!config.end_session_endpoint) {
      throw new Error(
        "Shopify logout endpoint not found"
      );
    }

    /*
     * IMPORTANT:
     * Use the actual origin that received the request.
     *
     * Local:
     * http://localhost:3000
     *
     * Ngrok:
     * https://phrasing-grader-profane.ngrok-free.dev
     *
     * Production:
     * https://shopify-cart-gamma.vercel.app
     */

    // const requestUrl = new URL(request.url);

    // const postLogoutRedirectUri =
    //   `${requestUrl.origin}/account`;
    const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");

if (!appUrl) {
  throw new Error(
    "NEXT_PUBLIC_APP_URL is missing"
  );
}

const postLogoutRedirectUri =
  `${appUrl}/account`;

    console.log(
      "REQUEST URL:",
      request.url
    );

    console.log(
      "POST LOGOUT REDIRECT:",
      postLogoutRedirectUri
    );

    // Build Shopify logout URL
    const logoutUrl = new URL(
      config.end_session_endpoint
    );

    // THIS MUST HAPPEN BEFORE THE DEBUG LOGS
    logoutUrl.searchParams.set(
      "id_token_hint",
      idToken
    );

    logoutUrl.searchParams.set(
      "post_logout_redirect_uri",
      postLogoutRedirectUri
    );

    console.log(
      "LOGOUT URL HAS ID TOKEN:",
      logoutUrl.searchParams.has(
        "id_token_hint"
      )
    );

    console.log(
      "LOGOUT URL HAS REDIRECT:",
      logoutUrl.searchParams.has(
        "post_logout_redirect_uri"
      )
    );

    console.log(
      "LOGOUT URL:",
      logoutUrl.origin +
        logoutUrl.pathname +
        "?id_token_hint=[REDACTED]" +
        "&post_logout_redirect_uri=" +
        encodeURIComponent(
          postLogoutRedirectUri
        )
    );

    console.log(
      "===================================="
    );

    const response = NextResponse.redirect(
      logoutUrl.toString()
    );

    // Clear local authentication cookies
    response.cookies.delete(
      "shopify_customer_access_token"
    );

    response.cookies.delete(
      "shopify_customer_refresh_token"
    );

    response.cookies.delete(
      "shopify_customer_id_token"
    );

    return response;

  } catch (error) {
    console.error(
      "SHOPIFY LOGOUT ERROR:",
      error
    );

    return NextResponse.json(
      {
        error: "Unable to logout from Shopify",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      {
        status: 500,
      }
    );
  }
}