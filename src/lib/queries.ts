import { shopifyFetch } from "./shopify";

const PRODUCTS_QUERY = `
  query Products {
    products(first: 10) {
      nodes {
        id
        title
        handle

        featuredImage {
          url
          altText
        }

        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
          variants(first: 1) {
  nodes {
    id
    availableForSale
  }
}
      }
    }
  }
`;

export async function getProducts() {
  const data = await shopifyFetch<{
    products: {
      nodes: Array<{
        id: string;
        title: string;
        handle: string;
        featuredImage: {
          url: string;
          altText: string | null;
        } | null;
        priceRange: {
          minVariantPrice: {
            amount: string;
            currencyCode: string;
          };
        };
         variants: {
    nodes: Array<{
      id: string;
      availableForSale: boolean;
    }>;
  };
      }>;
    };
  }>(PRODUCTS_QUERY);

  return data.products.nodes;
}
const PRODUCT_BY_HANDLE_QUERY = `
  query ProductByHandle($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
      description
      descriptionHtml
      availableForSale

      featuredImage {
        url
        altText
      }

      images(first: 10) {
        nodes {
          url
          altText
        }
      }

      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }

      options {
        name
        optionValues {
          name
        }
      }

      variants(first: 100) {
        nodes {
          id
          title
          availableForSale

          price {
            amount
            currencyCode
          }

          selectedOptions {
            name
            value
          }

          image {
            url
            altText
          }
        }
      }
    }
  }
`;

export async function getProductByHandle(handle: string) {
  const data = await shopifyFetch<{
    product: {
      id: string;
      title: string;
      handle: string;
      description: string;
      descriptionHtml: string;
      availableForSale: boolean;

      featuredImage: {
        url: string;
        altText: string | null;
      } | null;

      images: {
        nodes: Array<{
          url: string;
          altText: string | null;
        }>;
      };

      priceRange: {
        minVariantPrice: {
          amount: string;
          currencyCode: string;
        };
      };

      options: Array<{
        name: string;
        optionValues: Array<{
          name: string;
        }>;
      }>;

      variants: {
        nodes: Array<{
          id: string;
          title: string;
          availableForSale: boolean;

          price: {
            amount: string;
            currencyCode: string;
          };

          selectedOptions: Array<{
            name: string;
            value: string;
          }>;

          image: {
            url: string;
            altText: string | null;
          } | null;
        }>;
      };
    } | null;
  }>(PRODUCT_BY_HANDLE_QUERY, {
    handle,
  });

  return data.product;
}
// const CART_FIELDS = `
//   id
//   checkoutUrl
//   totalQuantity

//   cost {
//     subtotalAmount {
//     amount
//     currencyCode
//   }
//     totalAmount {
//       amount
//       currencyCode
//     }
//   }
//     discountAllocations(lineLevelOnly: true) {
//   discountedAmount {
//     amount
//     currencyCode
//   }
//   title
// }

//   lines(first: 50) {
//     nodes {
//       id
//       quantity
//       attributes {
//   key
//   value
// }

//       merchandise {
//         ... on ProductVariant {
//           id
//           title

//           product {
//             id
//             title
//             handle

//             featuredImage {
//               url
//               altText
//             }
//           }

//           price {
//             amount
//             currencyCode
//           }
//         }
//       }
//     }
//   }
// `;
const CART_FIELDS = `
  id
  checkoutUrl
  totalQuantity

  cost {
    subtotalAmount {
      amount
      currencyCode
    }
    totalAmount {
      amount
      currencyCode
    }
  }

  lines(first: 50) {
    nodes {
      id
      quantity

      attributes {
        key
        value
      }

      cost {
        subtotalAmount {
          amount
          currencyCode
        }
        totalAmount {
          amount
          currencyCode
        }
      }

      discountAllocations(lineLevelOnly: false) {
        discountedAmount {
          amount
          currencyCode
        }
        
      }

      merchandise {
        ... on ProductVariant {
          id
          title

          product {
            id
            title
            handle

            featuredImage {
              url
              altText
            }
          }

          price {
            amount
            currencyCode
          }
        }
      }
    }
  }
`;

const CART_CREATE_MUTATION = `
  mutation CartCreate($input: CartInput) {
    cartCreate(input: $input) {
      cart {
        ${CART_FIELDS}
      }

      userErrors {
        field
        message
      }

      warnings {
        code
        message
      }
    }
  }
`;

export async function createCart(
  merchandiseId: string,
  quantity = 1,
  bundleGroup?: string
) {
  const data = await shopifyFetch<{
    cartCreate: {
      cart: {
        id: string;
        checkoutUrl: string;
        totalQuantity: number;

        cost: {
          totalAmount: {
            amount: string;
            currencyCode: string;
          };
        };

        lines: {
          nodes: Array<{
            id: string;
            quantity: number;

            merchandise: {
              id: string;
              title: string;

              product: {
                id: string;
                title: string;
                handle: string;

                featuredImage: {
                  url: string;
                  altText: string | null;
                } | null;
              };

              price: {
                amount: string;
                currencyCode: string;
              };
            };
          }>;
        };
      } | null;

      userErrors: Array<{
        field: string[] | null;
        message: string;
      }>;

      warnings: Array<{
        code: string;
        message: string;
      }>;
    };
  }>(CART_CREATE_MUTATION, {
    input: {
      lines: [
        {
          merchandiseId,
          quantity,
          ...(bundleGroup
      ? {
          attributes: [
            {
              key: "_bundle_group",
              value: bundleGroup,
            },
          ],
        }
      : {}),
        },
      ],
    },
  });

  if (data.cartCreate.userErrors.length > 0) {
    throw new Error(
      data.cartCreate.userErrors
        .map((error) => error.message)
        .join(", ")
    );
  }

  if (!data.cartCreate.cart) {
    throw new Error("Unable to create cart");
  }

  return data.cartCreate.cart;
}
const CART_LINES_ADD_MUTATION = `
  mutation CartLinesAdd(
    $cartId: ID!
    $lines: [CartLineInput!]!
  ) {
    cartLinesAdd(
      cartId: $cartId
      lines: $lines
    ) {
      cart {
        ${CART_FIELDS}
      }

      userErrors {
        field
        message
      }

      warnings {
        code
        message
      }
    }
  }
`;

export async function addToCart(
  cartId: string,
  merchandiseId: string,
  quantity = 1,
    bundleGroup?: string
) {
  const data = await shopifyFetch<{
    cartLinesAdd: {
      cart: {
        id: string;
        checkoutUrl: string;
        totalQuantity: number;

        cost: {
          totalAmount: {
            amount: string;
            currencyCode: string;
          };
        };

        lines: {
          nodes: Array<{
            id: string;
            quantity: number;


            merchandise: {
              id: string;
              title: string;

              product: {
                id: string;
                title: string;
                handle: string;

                featuredImage: {
                  url: string;
                  altText: string | null;
                } | null;
              };

              price: {
                amount: string;
                currencyCode: string;
              };
            };
          }>;
        };
      } | null;

      userErrors: Array<{
        field: string[] | null;
        message: string;
      }>;

      warnings: Array<{
        code: string;
        message: string;
      }>;
    };
  }>(CART_LINES_ADD_MUTATION, {
    cartId,
    lines: [
      {
        merchandiseId,
        quantity,
        ...(bundleGroup
          ? {
              attributes: [
                {
                  key: "_bundle_group",
                  value: bundleGroup,
                },
              ],
            }
          : {}),
      },
    ],

  });

  if (data.cartLinesAdd.userErrors.length > 0) {
    throw new Error(
      data.cartLinesAdd.userErrors
        .map((error) => error.message)
        .join(", ")
    );
  }

  if (!data.cartLinesAdd.cart) {
    throw new Error("Unable to add product to cart");
  }

  return data.cartLinesAdd.cart;
}
const CART_QUERY = `
  query GetCart($cartId: ID!) {
    cart(id: $cartId) {
      ${CART_FIELDS}
    }
  }
`;

// export async function getCart(cartId: string) {
//   const data = await shopifyFetch<{
//     cart: {
//       id: string;
//       checkoutUrl: string;
//       totalQuantity: number;

//       cost: {
//         subtotalAmount: {
//     amount: string;
//     currencyCode: string;
//   };
//         totalAmount: {
//           amount: string;
//           currencyCode: string;
//         };
        
//       };
//       discountAllocations: Array<{
//   discountedAmount: {
//     amount: string;
//     currencyCode: string;
//   };
//   title: string;
// }>;


//       lines: {
//         nodes: Array<{
//           id: string;
//           quantity: number;
//                     attributes: Array<{
//             key: string;
//             value: string;
//           }>;


//           merchandise: {
//             id: string;
//             title: string;

//             product: {
//               id: string;
//               title: string;
//               handle: string;

//               featuredImage: {
//                 url: string;
//                 altText: string | null;
//               } | null;
//             };

//             price: {
//               amount: string;
//               currencyCode: string;
//             };
//           };
//         }>;
//       };
//     } | null;
//   }>(CART_QUERY, {
//     cartId,
//   });
  

//   return data.cart;
// }
export async function getCart(cartId: string) {
  const data = await shopifyFetch<{
    cart: {
      id: string;
      checkoutUrl: string;
      totalQuantity: number;

      cost: {
        subtotalAmount: {
          amount: string;
          currencyCode: string;
        };
        totalAmount: {
          amount: string;
          currencyCode: string;
        };
      };

      lines: {
        nodes: Array<{
          id: string;
          quantity: number;

          attributes: Array<{
            key: string;
            value: string;
          }>;

          cost: {
            subtotalAmount: {
              amount: string;
              currencyCode: string;
            };
            totalAmount: {
              amount: string;
              currencyCode: string;
            };
          };

          discountAllocations: Array<{
            discountedAmount: {
              amount: string;
              currencyCode: string;
            };
            
          }>;

          merchandise: {
            id: string;
            title: string;

            product: {
              id: string;
              title: string;
              handle: string;

              featuredImage: {
                url: string;
                altText: string | null;
              } | null;
            };

            price: {
              amount: string;
              currencyCode: string;
            };
          };
        }>;
      };
    } | null;
  }>(CART_QUERY, {
    cartId,
  });

  return data.cart;
}
const CART_LINES_UPDATE_MUTATION = `
  mutation CartLinesUpdate(
    $cartId: ID!
    $lines: [CartLineUpdateInput!]!
  ) {
    cartLinesUpdate(
      cartId: $cartId
      lines: $lines
    ) {
      cart {
        ${CART_FIELDS}
      }

      userErrors {
        field
        message
      }

      warnings {
        code
        message
      }
    }
  }
`;

export async function updateCartLine(
  cartId: string,
  lineId: string,
  quantity: number
) {
  const data = await shopifyFetch<{
    cartLinesUpdate: {
      cart: {
        id: string;
        checkoutUrl: string;
        totalQuantity: number;

        cost: {
          totalAmount: {
            amount: string;
            currencyCode: string;
          };
        };

        lines: {
          nodes: Array<{
            id: string;
            quantity: number;
              attributes: Array<{
    key: string;
    value: string;
  }>;

            merchandise: {
              id: string;
              title: string;

              product: {
                id: string;
                title: string;
                handle: string;

                featuredImage: {
                  url: string;
                  altText: string | null;
                } | null;
              };

              price: {
                amount: string;
                currencyCode: string;
              };
            };
          }>;
        };
      } | null;

      userErrors: Array<{
        field: string[] | null;
        message: string;
      }>;

      warnings: Array<{
        code: string;
        message: string;
      }>;
    };
  }>(CART_LINES_UPDATE_MUTATION, {
    cartId,
    lines: [
      {
        id: lineId,
        quantity,
      },
    ],
  });

  if (data.cartLinesUpdate.userErrors.length > 0) {
    throw new Error(
      data.cartLinesUpdate.userErrors
        .map((error) => error.message)
        .join(", ")
    );
  }

  if (!data.cartLinesUpdate.cart) {
    throw new Error("Unable to update cart");
  }

  return data.cartLinesUpdate.cart;
}
const CART_LINES_REMOVE_MUTATION = `
  mutation CartLinesRemove(
    $cartId: ID!
    $lineIds: [ID!]!
  ) {
    cartLinesRemove(
      cartId: $cartId
      lineIds: $lineIds
    ) {
      cart {
        ${CART_FIELDS}
      }

      userErrors {
        field
        message
      }

      warnings {
        code
        message
      }
    }
  }
`;

export async function removeCartLine(
  cartId: string,
  lineId: string
) {
  const data = await shopifyFetch<{
    cartLinesRemove: {
      cart: {
        id: string;
        checkoutUrl: string;
        totalQuantity: number;

        cost: {
          totalAmount: {
            amount: string;
            currencyCode: string;
          };
        };

        lines: {
          nodes: Array<{
            id: string;
            quantity: number;

            merchandise: {
              id: string;
              title: string;

              product: {
                id: string;
                title: string;
                handle: string;

                featuredImage: {
                  url: string;
                  altText: string | null;
                } | null;
              };

              price: {
                amount: string;
                currencyCode: string;
              };
            };
          }>;
        };
      } | null;

      userErrors: Array<{
        field: string[] | null;
        message: string;
      }>;
    };
  }>(CART_LINES_REMOVE_MUTATION, {
    cartId,
    lineIds: [lineId],
  });

  if (data.cartLinesRemove.userErrors.length > 0) {
    throw new Error(
      data.cartLinesRemove.userErrors
        .map((error) => error.message)
        .join(", ")
    );
  }

  if (!data.cartLinesRemove.cart) {
    throw new Error("Unable to remove item from cart");
  }

  return data.cartLinesRemove.cart;
}