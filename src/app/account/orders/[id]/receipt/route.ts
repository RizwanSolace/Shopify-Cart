import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import PDFDocument from "pdfkit";

type ReceiptRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: Request,
  { params }: ReceiptRouteProps
) {
  try {
    const { id } = await params;

    const cookieStore = await cookies();

    const accessToken = cookieStore.get(
      "shopify_customer_access_token"
    )?.value;

    if (!accessToken) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const storeDomain =
      process.env.SHOPIFY_STORE_DOMAIN;

    if (!storeDomain) {
      throw new Error(
        "SHOPIFY_STORE_DOMAIN is missing"
      );
    }

    /*
     * The orders page passes the numeric Shopify order ID.
     * Convert it to Shopify's GID.
     */
    const orderId = `gid://shopify/Order/${id}`;

    /*
     * Discover Customer Account API
     */
    const discoveryResponse = await fetch(
      `https://${storeDomain}/.well-known/customer-account-api`,
      {
        cache: "no-store",
      }
    );

    if (!discoveryResponse.ok) {
      throw new Error(
        "Unable to discover Shopify Customer API"
      );
    }

    const config =
      await discoveryResponse.json();

    /*
     * Fetch the order belonging to the
     * currently authenticated customer.
     */
    const query = `
      query OrderReceipt($id: ID!) {
        order(id: $id) {
          id
          name
          number
          processedAt
          financialStatus
          fulfillmentStatus

          totalPrice {
            amount
            currencyCode
          }

          subtotal {
            amount
            currencyCode
          }

          totalShipping {
            amount
            currencyCode
          }

          totalTax {
            amount
            currencyCode
          }

          shippingAddress {
            firstName
            lastName
            address1
            address2
            city
            province
            zip
            country
          }

          billingAddress {
            firstName
            lastName
            address1
            address2
            city
            province
            zip
            country
          }

          lineItems(first: 50) {
            nodes {
              name
              quantity

              currentTotalPrice {
                amount
                currencyCode
              }
            }
          }
        }
      }
    `;

    const response = await fetch(
      config.graphql_api,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: accessToken,
        },
        body: JSON.stringify({
          query,
          variables: {
            id: orderId,
          },
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error(
        "Receipt Shopify API error:",
        result
      );

      return NextResponse.json(
        {
          error:
            "Unable to retrieve order information",
        },
        { status: 500 }
      );
    }

    const order = result.data?.order;

    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    /*
     * Generate PDF
     */
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
    });

    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => {
      chunks.push(chunk);
    });

    const pdfPromise = new Promise<Buffer>(
      (resolve, reject) => {
        doc.on("end", () => {
          resolve(Buffer.concat(chunks));
        });

        doc.on("error", reject);
      }
    );

    const currency = (
      amount: string,
      currencyCode: string
    ) => {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currencyCode,
      }).format(Number(amount));
    };

    const formatDate = (date: string) => {
      return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(date));
    };

    /*
     * Header
     */
    doc
      .fontSize(22)
      .font("Helvetica-Bold")
      .text("ORDER RECEIPT");

    doc
      .moveDown(0.5)
      .fontSize(10)
      .font("Helvetica")
      .text("Thank you for your purchase.");

    doc.moveDown(1);

    /*
     * Order information
     */
    doc
      .fontSize(11)
      .font("Helvetica-Bold")
      .text(`Order: ${order.name}`);

    doc
      .fontSize(10)
      .font("Helvetica")
      .text(
        `Order Date: ${formatDate(
          order.processedAt
        )}`
      );

    doc.text(
      `Payment: ${
        order.financialStatus || "Unknown"
      }`
    );

    doc.text(
      `Fulfillment: ${
        order.fulfillmentStatus ||
        "Unfulfilled"
      }`
    );

    doc.moveDown(1);

    /*
     * Divider
     */
    doc
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();

    doc.moveDown(1);

    /*
     * Customer addresses
     */
    doc
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("Customer Information");

    doc.moveDown(0.5);

    const billing = order.billingAddress;

    if (billing) {
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(
          `${billing.firstName || ""} ${
            billing.lastName || ""
          }`
        );

      if (billing.address1) {
        doc.text(billing.address1);
      }

      if (billing.address2) {
        doc.text(billing.address2);
      }

      doc.text(
        `${billing.city || ""}${
          billing.province
            ? `, ${billing.province}`
            : ""
        }`
      );

      doc.text(
        `${billing.zip || ""}, ${
          billing.country || ""
        }`
      );
    }

    doc.moveDown(1);

    /*
     * Items
     */
    doc
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("Items");

    doc.moveDown(0.5);

    order.lineItems.nodes.forEach(
      (item: {
        name: string;
        quantity: number;
        currentTotalPrice: {
          amount: string;
          currencyCode: string;
        } | null;
      }) => {
        const price = item.currentTotalPrice
          ? currency(
              item.currentTotalPrice.amount,
              item.currentTotalPrice.currencyCode
            )
          : "Price unavailable";

        doc
          .fontSize(10)
          .font("Helvetica")
          .text(
            `${item.name} × ${item.quantity}    ${price}`
          );

        doc.moveDown(0.2);
      }
    );

    doc.moveDown(1);

    /*
     * Summary
     */
    doc
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();

    doc.moveDown(1);

    doc
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("Order Summary");

    doc.moveDown(0.5);

    if (order.subtotal) {
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(
          `Subtotal: ${currency(
            order.subtotal.amount,
            order.subtotal.currencyCode
          )}`
        );
    }

    if (order.totalShipping) {
      doc.text(
        `Shipping: ${currency(
          order.totalShipping.amount,
          order.totalShipping.currencyCode
        )}`
      );
    }

    if (order.totalTax) {
      doc.text(
        `Tax: ${currency(
          order.totalTax.amount,
          order.totalTax.currencyCode
        )}`
      );
    }

    doc.moveDown(0.5);

    doc
      .fontSize(14)
      .font("Helvetica-Bold")
      .text(
        `Total: ${currency(
          order.totalPrice.amount,
          order.totalPrice.currencyCode
        )}`
      );

    /*
     * Shipping address
     */
    doc.moveDown(1.5);

    doc
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("Shipping Address");

    doc.moveDown(0.5);

    const shipping = order.shippingAddress;

    if (shipping) {
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(
          `${shipping.firstName || ""} ${
            shipping.lastName || ""
          }`
        );

      if (shipping.address1) {
        doc.text(shipping.address1);
      }

      if (shipping.address2) {
        doc.text(shipping.address2);
      }

      doc.text(
        `${shipping.city || ""}${
          shipping.province
            ? `, ${shipping.province}`
            : ""
        }`
      );

      doc.text(
        `${shipping.zip || ""}, ${
          shipping.country || ""
        }`
      );
    }

    doc.moveDown(2);

    doc
      .fontSize(9)
      .font("Helvetica")
      .text(
        "This receipt was generated from your customer order."
      );

    doc.end();

    const pdf = await pdfPromise;

    return new NextResponse(pdf as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Order-${order.number}-Receipt.pdf"`,
        "Content-Length": pdf.length.toString(),
      },
    });
  } catch (error) {
    console.error(
      "RECEIPT GENERATION ERROR:",
      error
    );

    return NextResponse.json(
      {
        error: "Unable to generate receipt",
      },
      { status: 500 }
    );
  }
}