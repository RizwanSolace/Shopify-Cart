import { NextRequest, NextResponse } from "next/server";
import {
  updateCartLine,
  removeCartLine,
} from "@/lib/queries";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      action,
      lineId,
      quantity,
    } = body;

    const cartId = request.cookies.get("cartId")?.value;

    if (!cartId) {
      return NextResponse.json(
        {
          error: "Cart not found",
        },
        {
          status: 404,
        }
      );
    }

    if (!lineId) {
      return NextResponse.json(
        {
          error: "lineId is required",
        },
        {
          status: 400,
        }
      );
    }

    let cart;

    if (action === "update") {
      if (!quantity || quantity < 1) {
        return NextResponse.json(
          {
            error: "Quantity must be at least 1",
          },
          {
            status: 400,
          }
        );
      }

      cart = await updateCartLine(
        cartId,
        lineId,
        quantity
      );
    } else if (action === "remove") {
      cart = await removeCartLine(
        cartId,
        lineId
      );
    } else {
      return NextResponse.json(
        {
          error: "Invalid action",
        },
        {
          status: 400,
        }
      );
    }

    return NextResponse.json({
      cart,
    });
  } catch (error) {
    console.error("Cart update error:", error);

    return NextResponse.json(
      {
        error: "Unable to update cart",
      },
      {
        status: 500,
      }
    );
  }
}