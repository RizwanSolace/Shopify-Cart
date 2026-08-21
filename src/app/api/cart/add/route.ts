import { NextRequest, NextResponse } from "next/server";
import { addToCart, createCart } from "@/lib/queries";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { merchandiseId, quantity = 1 } = body;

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
        quantity
      );
    } else {
      // No cart → create the first cart
      cart = await createCart(
        merchandiseId,
        quantity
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
    console.error("Add to cart error:", error);

    return NextResponse.json(
      {
        error: "Unable to add product to cart",
      },
      {
        status: 500,
      }
    );
  }
}