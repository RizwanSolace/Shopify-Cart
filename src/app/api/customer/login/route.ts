import { NextResponse } from "next/server";
import crypto from "crypto";

const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN!;
const SHOPIFY_CLIENT_ID = process.env.SHOPIFY_CLIENT_ID!;

function generateRandomString(length = 64) {
  return crypto.randomBytes(length).toString("base64url");
}

function generateCodeChallenge(verifier: string) {
  return crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
}

export async function GET(request: Request) {
  try {
    if (!SHOPIFY_STORE_DOMAIN) {
      throw new Error("SHOPIFY_STORE_DOMAIN is missing");
    }

    if (!SHOPIFY_CLIENT_ID) {
      throw new Error("SHOPIFY_CLIENT_ID is missing");
    }

    // Discover Shopify OAuth endpoints
    const discoveryResponse = await fetch(
      `https://${SHOPIFY_STORE_DOMAIN}/.well-known/openid-configuration`,
      {
        cache: "no-store",
      }
    );

    if (!discoveryResponse.ok) {
      throw new Error(
        `Shopify discovery failed: ${discoveryResponse.status} ${discoveryResponse.statusText}`
      );
    }

    const config = await discoveryResponse.json();

    if (!config.authorization_endpoint) {
      throw new Error(
        "Shopify authorization endpoint was not returned"
      );
    }

    // Generate OAuth security values
    const state = generateRandomString();
    const nonce = generateRandomString();
    const codeVerifier = generateRandomString(64);
    const codeChallenge = generateCodeChallenge(codeVerifier);

    // Use the actual public origin that received this request
    //const requestUrl = new URL(request.url);
    console.log("ENV APP URL:", process.env.NEXT_PUBLIC_APP_URL);
console.log("REQUEST URL:", request.url);

  // const callbackUrl =
  // `${requestUrl.origin}/api/customer/callback`;
  const callbackUrl =
  `${process.env.NEXT_PUBLIC_APP_URL}/api/customer/callback`;
      console.log("FINAL CALLBACK URL:", callbackUrl);

    console.log("========== SHOPIFY LOGIN ==========");
    console.log("Request URL:", request.url);
    console.log("Callback URL:", callbackUrl);
    console.log("State:", state);
    console.log("Has code verifier:", !!codeVerifier);
    console.log("===================================");

    // Build Shopify authorization URL
    const authorizationUrl = new URL(
      config.authorization_endpoint
    );

    authorizationUrl.searchParams.set(
      "client_id",
      SHOPIFY_CLIENT_ID
    );

    authorizationUrl.searchParams.set(
      "response_type",
      "code"
    );

    authorizationUrl.searchParams.set(
      "redirect_uri",
      callbackUrl
    );

    authorizationUrl.searchParams.set(
      "scope",
      "openid email customer-account-api:full"
    );

    authorizationUrl.searchParams.set(
      "state",
      state
    );

    authorizationUrl.searchParams.set(
      "nonce",
      nonce
    );

    authorizationUrl.searchParams.set(
      "code_challenge",
      codeChallenge
    );

    authorizationUrl.searchParams.set(
      "code_challenge_method",
      "S256"
    );

    const response = NextResponse.redirect(
      authorizationUrl.toString()
    );

    const cookieOptions = {
      httpOnly: true,
      secure:  process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 600,
    };

    response.cookies.set(
      "shopify_code_verifier",
      codeVerifier,
      cookieOptions
    );

    response.cookies.set(
      "shopify_oauth_state",
      state,
      cookieOptions
    );

    response.cookies.set(
      "shopify_oauth_nonce",
      nonce,
      cookieOptions
    );

    return response;

  } catch (error) {
    console.error(
      "SHOPIFY CUSTOMER LOGIN ERROR:",
      error
    );

    return NextResponse.json(
      {
        error: "Unable to start Shopify customer login",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}