import type { WayfairProduct, WayfairSearchResult } from "@/lib/wayfair/types";

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(price);
}

function ProductCard({ product }: { product: WayfairProduct }) {
  const discount =
    product.listPrice && product.listPrice > product.price
      ? Math.round((1 - product.price / product.listPrice) * 100)
      : null;

  return (
    <a
      href={product.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 transition hover:border-[#FF5C28]/50 hover:bg-zinc-900"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={product.imageUrl}
        alt={product.name}
        className="h-20 w-20 shrink-0 rounded-lg object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white group-hover:text-[#FF5C28]">
          {product.name}
        </p>
        <p className="text-xs text-zinc-500">{product.brand}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#FF5C28]">
            {formatPrice(product.price)}
          </span>
          {product.listPrice && product.listPrice > product.price && (
            <span className="text-xs text-zinc-500 line-through">
              {formatPrice(product.listPrice)}
            </span>
          )}
          {discount && (
            <span className="rounded bg-green-950 px-1.5 py-0.5 text-xs text-green-400">
              -{discount}%
            </span>
          )}
          <span className="text-xs text-zinc-400">
            ★ {product.rating} ({product.reviewCount.toLocaleString()})
          </span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {product.colors.slice(0, 2).map((color) => (
            <span
              key={color}
              className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300"
            >
              {color}
            </span>
          ))}
          {product.styles.slice(0, 1).map((style) => (
            <span
              key={style}
              className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300"
            >
              {style}
            </span>
          ))}
          {product.quickShip && (
            <span className="rounded bg-[#FF5C28]/20 px-1.5 py-0.5 text-[10px] text-[#FF5C28]">
              Quick Ship
            </span>
          )}
          {product.deliveryEstimate && (
            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
              {product.deliveryEstimate}
            </span>
          )}
        </div>
      </div>
    </a>
  );
}

export function WayfairSearchResults({ result }: { result: WayfairSearchResult }) {
  return (
    <div className="mt-2 space-y-3 rounded-xl border border-[#FF5C28]/30 bg-[rgb(255_92_40/0.08)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-[#FF5C28]">
              Wayfair Search
            </p>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                result.source === "live"
                  ? "bg-green-950 text-green-400"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {result.source === "live" ? "Live" : "Demo"}
            </span>
          </div>
          <p className="text-sm text-zinc-200">
            {result.source === "live"
              ? `${result.totalMatches.toLocaleString()} total on Wayfair · showing ${result.products.length}`
              : `${result.totalMatches} demo match${result.totalMatches === 1 ? "" : "es"}`}{" "}
            for &ldquo;{result.query}&rdquo;
          </p>
          {result.note && (
            <p className="mt-1 text-xs text-zinc-500">{result.note}</p>
          )}
        </div>
        <a
          href={result.searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-[#FF5C28] px-3 py-1.5 text-xs font-medium text-black hover:bg-[#ff7347]"
        >
          Browse on Wayfair →
        </a>
      </div>

      {Object.keys(result.appliedFilters).length > 1 && (
        <div className="flex flex-wrap gap-1">
          {Object.entries(result.appliedFilters)
            .filter(([key]) => key !== "query")
            .map(([key, value]) => (
              <span
                key={key}
                className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-300"
              >
                {key}: {String(value)}
              </span>
            ))}
        </div>
      )}

      {result.products.length > 0 ? (
        <div className="grid gap-2">
          {result.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-zinc-400">
          No products matched your filters. Try broader terms or use the Wayfair
          link above.
        </p>
      )}
    </div>
  );
}

export function isWayfairSearchResult(value: unknown): value is WayfairSearchResult {
  if (!value || typeof value !== "object") return false;
  const result = value as WayfairSearchResult;
  return (
    typeof result.query === "string" &&
    Array.isArray(result.products) &&
    typeof result.searchUrl === "string" &&
    (result.source === "live" || result.source === "catalog")
  );
}
