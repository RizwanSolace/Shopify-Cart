const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN;
const SHOPIFY_STOREFRONT_PRIVATE_TOKEN =
  process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN!;

const SHOPIFY_API_VERSION = "2026-07";

const SHOPIFY_API_URL =
  `https://${SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;

export async function shopifyFetch<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(SHOPIFY_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
       "Shopify-Storefront-Private-Token":
        SHOPIFY_STOREFRONT_PRIVATE_TOKEN,

    },
    body: JSON.stringify({
      query,
      variables,
    }),
  });

  if (!response.ok) {
  const errorBody = await response.text();

  console.error("SHOPIFY HTTP ERROR");
  console.error("URL:", SHOPIFY_API_URL);
  console.error("STATUS:", response.status);
  console.error("BODY:", errorBody);

  throw new Error(
    `Shopify API error: ${response.status} ${response.statusText} - ${errorBody}`
  );
}

  const result = await response.json();

  if (result.errors) {
    console.error(result.errors);
    throw new Error("Shopify GraphQL request failed");
  }

  return result.data;
}