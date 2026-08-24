import crypto from "crypto";

const SHOPIFY_STORE_DOMAIN =
  process.env.SHOPIFY_STORE_DOMAIN;

const SHOPIFY_CUSTOMER_CLIENT_ID =
  process.env.SHOPIFY_CUSTOMER_CLIENT_ID;

if (!SHOPIFY_STORE_DOMAIN) {
  throw new Error(
    "SHOPIFY_STORE_DOMAIN is not configured"
  );
}

if (!SHOPIFY_CUSTOMER_CLIENT_ID) {
  throw new Error(
    "SHOPIFY_CUSTOMER_CLIENT_ID is not configured"
  );
}

export const CUSTOMER_REDIRECT_URI =
  `${process.env.NEXT_PUBLIC_APP_URL}/account/authorize`;

export function generateRandomString(
  length = 32
) {
  return crypto
    .randomBytes(length)
    .toString("base64url");
}
export function generateNonce() {
  return generateRandomString(32);
}

export function generateCodeVerifier() {
  return generateRandomString(32);
}

export function generateState() {
  return generateRandomString(32);
}

export async function generateCodeChallenge(
  codeVerifier: string
) {
  const hash = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest();

  return hash.toString("base64url");
}

export async function getOpenIdConfiguration() {
  const response = await fetch(
    `https://${SHOPIFY_STORE_DOMAIN}/.well-known/openid-configuration`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Unable to fetch Shopify OpenID configuration: ${response.status}`
    );
  }

  return response.json();
}

export async function getCustomerApiConfiguration() {
  const response = await fetch(
    `https://${SHOPIFY_STORE_DOMAIN}/.well-known/customer-account-api`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Unable to fetch Customer Account API configuration: ${response.status}`
    );
  }

  return response.json();
}

export {
  SHOPIFY_CUSTOMER_CLIENT_ID,
};