import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN!;
const SHOPIFY_CLIENT_ID = process.env.SHOPIFY_CLIENT_ID!;

// const CALLBACK_URL =
//   "https://phrasing-grader-profane.ngrok-free.dev/api/customer/callback";
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);

    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const error = url.searchParams.get("error");

    if (error) {
      return NextResponse.json(
        {
          error: "Shopify authentication failed",
          details: error,
        },
        { status: 400 }
      );
    }

    if (!code || !state) {
      return NextResponse.json(
        {
          error: "Missing authorization code or state",
        },
        { status: 400 }
      );
    }

    // const storedState = cookies["shopify_oauth_state"];
    // const codeVerifier = cookies["shopify_code_verifier"];
    const cookieStore = await cookies();

const storedState = cookieStore.get("shopify_oauth_state")?.value;
const codeVerifier = cookieStore.get("shopify_code_verifier")?.value;
console.log("========== SHOPIFY OAUTH DEBUG ==========");
console.log("REQUEST URL:", request.url);
console.log("RECEIVED STATE:", state);
console.log("STORED STATE:", storedState);
console.log("STATE MATCH:", storedState === state);
console.log("HAS CODE VERIFIER:", !!codeVerifier);
console.log(
  "COOKIE HEADER:",
  request.headers.get("cookie")
);
console.log("=========================================");
    const callbackUrl = new URL(
      "/api/customer/callback",
      process.env.NEXT_PUBLIC_APP_URL || request.url
    ).toString();

    // Validate OAuth state
    if (!storedState || storedState !== state) {
      return NextResponse.json(
        {
          error: "Invalid OAuth state",
        },
        { status: 400 }
      );
    }

    if (!codeVerifier) {
      return NextResponse.json(
        {
          error: "Missing PKCE code verifier",
        },
        { status: 400 }
      );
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
        `Shopify discovery failed: ${discoveryResponse.status}`
      );
    }

    const config = await discoveryResponse.json();

    // Exchange authorization code for access token
    const tokenResponse = await fetch(
      config.token_endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          client_id: SHOPIFY_CLIENT_ID,
          code,
          redirect_uri: callbackUrl,
          code_verifier: codeVerifier,
        }).toString(),
      }
    );

    const tokenData = await tokenResponse.json();
    console.log("========== TOKEN DEBUG ==========");
console.log("Token response keys:", Object.keys(tokenData));
console.log("Has access_token:", !!tokenData.access_token);
console.log("Has id_token:", !!tokenData.id_token);
console.log("Has refresh_token:", !!tokenData.refresh_token);

if (tokenData.id_token) {
const [, payload] = tokenData.id_token.split(".");

  const decodedPayload = JSON.parse(
    Buffer.from(payload, "base64url").toString("utf8")
  );

  console.log("========== ID TOKEN CLAIMS ==========");
  console.log("iss:", decodedPayload.iss);
  console.log("aud:", decodedPayload.aud);
  console.log("sub:", decodedPayload.sub);
  console.log("nonce:", decodedPayload.nonce);
  console.log("exp:", decodedPayload.exp);
  console.log("iat:", decodedPayload.iat);
  console.log("=====================================");
}


    if (!tokenResponse.ok) {
      console.error("Shopify token error:", tokenData);

      return NextResponse.json(
        {
          error: "Unable to obtain Shopify customer access token",
          details: tokenData,
        },
        { status: 400 }
      );
    }

    console.log("Shopify customer authentication successful");
    
    // Redirect customer back to storefront
    // const response = NextResponse.redirect(
    //   new URL("/account", request.url)
    // );
    const response = NextResponse.redirect(
  new URL(
    "/account",
    process.env.NEXT_PUBLIC_APP_URL!
  )
);
 response.cookies.set(
  "shopify_customer_id_token",
  tokenData.id_token,
  {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: tokenData.expires_in || 3600,
  }
);


    // Store access token securely
    response.cookies.set(
      "shopify_customer_access_token",
      tokenData.access_token,
      {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: tokenData.expires_in || 3600,
      }
    );
   
    // Store ID token for Shopify logout
if (tokenData.id_token) {
  response.cookies.set(
    "shopify_customer_id_token",
    tokenData.id_token,
    {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: tokenData.expires_in || 3600,
    }
  );
}

    // Store refresh token if Shopify returned one
    if (tokenData.refresh_token) {
      response.cookies.set(
        "shopify_customer_refresh_token",
        tokenData.refresh_token,
        {
          httpOnly: true,
          secure: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 30,
        }
      );
    }

    // Remove temporary OAuth cookies
    response.cookies.delete("shopify_oauth_state");
    response.cookies.delete("shopify_code_verifier");
    response.cookies.delete("shopify_oauth_nonce");

    return response;
  } catch (error) {
    console.error("SHOPIFY CALLBACK ERROR:", error);

    return NextResponse.json(
      {
        error: "Shopify customer callback failed",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}