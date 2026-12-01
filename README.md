This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Shopify account deletion credentials

Customer login uses `SHOPIFY_CLIENT_ID` (the Customer Account API client ID).
Account deletion separately requires these server-only variables in `.env.local`
and in the deployment environment:

```dotenv
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_ADMIN_CLIENT_ID=your-dev-dashboard-app-client-id
SHOPIFY_ADMIN_CLIENT_SECRET=your-dev-dashboard-app-secret
```

Copy both Admin credentials from the same app in Shopify Dev Dashboard → Settings.
Install that app on the target store with `write_customers` access. The client
credentials grant requires the app and store to belong to the same organization.
Do not substitute the Customer Account API client ID or a Storefront API token.
Restart the local server or redeploy after configuring the variables.

An `application_cannot_be_found` response means Shopify could not resolve the
app for the Admin OAuth request; check the Admin client ID and app installation.
The route deliberately does not log token responses or return credential setup
details to customers.

See [Shopify client credentials documentation](https://shopify.dev/docs/apps/build/authentication-authorization/client-credentials-grant)
and [customerDelete requirements](https://shopify.dev/docs/api/admin-graphql/latest/mutations/customerDelete).

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
