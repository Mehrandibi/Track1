import { WAYFAIR_CATALOG } from "./catalog";
import type {
  WayfairProduct,
  WayfairSearchParams,
  WayfairSearchResult,
  WayfairSortBy,
} from "./types";
import { searchWayfairLive } from "./unwrangle";

function normalize(value: string): string {
  return value.toLowerCase().trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(/[\s,/+-]+/)
    .filter((token) => token.length > 1);
}

function matchesField(values: string[], needle?: string): boolean {
  if (!needle) return true;
  const normalized = normalize(needle);
  return values.some(
    (value) =>
      normalize(value).includes(normalized) ||
      normalized.includes(normalize(value)),
  );
}

function scoreProduct(product: WayfairProduct, queryTokens: string[]): number {
  const haystack = [
    product.name,
    product.brand,
    ...product.features,
    ...product.styles,
    ...product.colors,
    ...product.materials,
    ...product.rooms,
    product.dimensions ?? "",
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;
  for (const token of queryTokens) {
    if (haystack.includes(token)) score += 3;
  }

  if (product.quickShip) score += 0.5;
  score += product.rating * 0.25;

  return score;
}

function sortProducts(
  products: WayfairProduct[],
  sortBy: WayfairSortBy,
): WayfairProduct[] {
  const sorted = [...products];

  switch (sortBy) {
    case "price_low":
      return sorted.sort((a, b) => a.price - b.price);
    case "price_high":
      return sorted.sort((a, b) => b.price - a.price);
    case "rating":
      return sorted.sort(
        (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      );
    case "relevance":
    default:
      return sorted;
  }
}

function buildAppliedFilters(
  params: WayfairSearchParams,
): Record<string, string | number | boolean> {
  const sortBy = params.sortBy ?? "relevance";
  const appliedFilters: Record<string, string | number | boolean> = {
    query: params.query,
  };

  if (params.room) appliedFilters.room = params.room;
  if (params.style) appliedFilters.style = params.style;
  if (params.color) appliedFilters.color = params.color;
  if (params.material) appliedFilters.material = params.material;
  if (params.minPrice !== undefined) appliedFilters.minPrice = params.minPrice;
  if (params.maxPrice !== undefined) appliedFilters.maxPrice = params.maxPrice;
  if (sortBy !== "relevance") appliedFilters.sortBy = sortBy;

  return appliedFilters;
}

/** Build a Wayfair keyword search URL with the best available filters encoded. */
export function buildWayfairSearchUrl(params: WayfairSearchParams): string {
  const terms = [params.query];

  if (params.color) terms.push(params.color);
  if (params.style) terms.push(params.style);
  if (params.material) terms.push(params.material);
  if (params.room) terms.push(params.room);

  const keyword = terms.join(" ").replace(/\s+/g, "+");
  const url = new URL("https://www.wayfair.com/keyword.php");
  url.searchParams.set("keyword", keyword);

  if (params.minPrice !== undefined) {
    url.searchParams.set("minprice", String(params.minPrice));
  }
  if (params.maxPrice !== undefined) {
    url.searchParams.set("maxprice", String(params.maxPrice));
  }

  return url.toString();
}

export function searchWayfairCatalog(
  params: WayfairSearchParams,
): WayfairSearchResult {
  const queryTokens = tokenize(params.query);
  const sortBy = params.sortBy ?? "relevance";
  const maxResults = params.maxResults ?? 6;

  let products = WAYFAIR_CATALOG.filter((product) => {
    if (params.room && !product.rooms.includes(params.room)) return false;
    if (!matchesField(product.styles, params.style)) return false;
    if (!matchesField(product.colors, params.color)) return false;
    if (!matchesField(product.materials, params.material)) return false;
    if (params.minPrice !== undefined && product.price < params.minPrice) {
      return false;
    }
    if (params.maxPrice !== undefined && product.price > params.maxPrice) {
      return false;
    }

    if (queryTokens.length === 0) return true;

    const haystack = [
      product.name,
      product.brand,
      ...product.features,
      ...product.styles,
      ...product.colors,
      ...product.materials,
      ...product.rooms,
    ]
      .join(" ")
      .toLowerCase();

    return queryTokens.some((token) => haystack.includes(token));
  });

  if (sortBy === "relevance" && queryTokens.length > 0) {
    products = products
      .map((product) => ({
        product,
        score: scoreProduct(product, queryTokens),
      }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ product }) => product);
  } else {
    products = sortProducts(products, sortBy);
  }

  const totalMatches = products.length;
  products = products.slice(0, maxResults);

  return {
    query: params.query,
    appliedFilters: buildAppliedFilters(params),
    searchUrl: buildWayfairSearchUrl(params),
    totalMatches,
    products,
    source: "catalog",
    note:
      totalMatches > 0
        ? "Demo catalog results. Add UNWRANGLE_API_KEY for live Wayfair data."
        : "No catalog matches. Add UNWRANGLE_API_KEY for live Wayfair search.",
  };
}

/** Search Wayfair — live via Unwrangle when configured, else demo catalog. */
export async function searchWayfair(
  params: WayfairSearchParams,
): Promise<WayfairSearchResult> {
  const appliedFilters = buildAppliedFilters(params);

  try {
    const live = await searchWayfairLive(params);

    if (live && live.products.length > 0) {
      return {
        query: params.query,
        appliedFilters,
        searchUrl: live.searchUrl,
        totalMatches: live.totalResults,
        products: live.products,
        source: "live",
        note: `Live results from Wayfair (${live.products.length} shown of ${live.totalResults.toLocaleString()} total).`,
      };
    }

    if (live) {
      const catalogFallback = searchWayfairCatalog(params);
      return {
        ...catalogFallback,
        searchUrl: live.searchUrl,
        note:
          "Live Wayfair search returned no products after filters. Showing demo catalog fallback.",
      };
    }
  } catch (error) {
    const catalogFallback = searchWayfairCatalog(params);
    const message =
      error instanceof Error ? error.message : "Live search unavailable";
    return {
      ...catalogFallback,
      note: `Live search failed (${message}). Showing demo catalog instead.`,
    };
  }

  return searchWayfairCatalog(params);
}
