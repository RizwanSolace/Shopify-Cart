import { NextRequest, NextResponse } from "next/server";
import { addToCart, createCart } from "@/lib/queries";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { merchandiseId, quantity = 1, bundleGroup, } = body;

    if (!merchandiseId) {
      return NextResponse.json(
        {
          error: "merchandiseId is required",
        },
        {
          status: 400,
        }
      );
    }

    const existingCartId = request.cookies.get("cartId")?.value;

    let cart;

    if (existingCartId) {
      // Existing cart → add another product
      cart = await addToCart(
        existingCartId,
        merchandiseId,
        quantity,
        bundleGroup
      );
    } else {
      // No cart → create the first cart
      cart = await createCart(
        merchandiseId,
        quantity,
        bundleGroup
      );
    }

    const response = NextResponse.json({
      cart,
    });

    response.cookies.set("cartId", cart.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("========== ADD TO CART ERROR ==========");
  console.error(error);
  console.error("========================================");

  return NextResponse.json(
    {
      error:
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