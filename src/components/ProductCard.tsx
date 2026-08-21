import Link from "next/link";

type Product = {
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
};

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const price = product.priceRange.minVariantPrice;

  return (
    <Link href={`/products/${product.handle}`} className="group block">
      <article>
        {product.featuredImage ? (
          <img
            src={product.featuredImage.url}
            alt={product.featuredImage.altText ?? product.title}
            className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex aspect-[4/5] items-center justify-center bg-[#e4ded2] text-sm text-[var(--muted)]">
            No image
          </div>
        )}

        <div className="flex items-start justify-between gap-3 pt-4">
          <h2 className="font-serif text-xl text-[var(--ink)]">
            {product.title}
          </h2>

          <p className="pt-1 text-sm font-medium text-[var(--muted)]">
            {price.currencyCode} {price.amount}
          </p>
        </div>
      </article>
    </Link>
  );
}