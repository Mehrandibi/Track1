import type { WayfairProduct, WayfairSearchParams } from "./types";

const UNWRANGLE_API_URL = "https://data.unwrangle.com/api/getter/";

interface UnwrangleProduct {
  url: string;
  thumbnail: string;
  name: string;
  brand: string;
  variants: string[];
  rating: number;
  total_reviews: number;
  price: number;
  list_price?: number | null;
  features: string[];
  is_quick_ship?: boolean;
  est_delivery_date?: string | null;
  retailer_badge?: string | null;
  wayfair_verified?: boolean;
  current_variant?: string;
}

interface UnwrangleResponse {
  success: boolean;
  search_url?: string;
  page?: number;
  total_results?: number;
  result_count?: number;
  results?: UnwrangleProduct[];
  message?: string;
}

export function getUnwrangleApiKey(): string | undefined {
  const key = process.env.UNWRANGLE_API_KEY?.trim();
  return key || undefined;
}

/** Combine agent filters into a single Wayfair search string. */
export function buildLiveSearchQuery(params: WayfairSearchParams): string {
  const parts = [params.query];
  if (params.room) parts.push(params.room);
  if (params.style) parts.push(params.style);
  if (params.color) parts.push(params.color);
  if (params.material) parts.push(params.material);
  return parts.join(" ").trim();
}

function productIdFromUrl(url: string): string {
  const match = url.match(/\/pdp\/([^/?#]+)/i);
  return match?.[1] ?? url;
}

function mapUnwrangleProduct(item: UnwrangleProduct): WayfairProduct {
  const features = [...item.features];
  if (item.est_delivery_date) features.push(item.est_delivery_date);
  if (item.retailer_badge) features.push(item.retailer_badge);
  if (item.wayfair_verified) features.push("Wayfair Verified");

  return {
    id: productIdFromUrl(item.url),
    name: item.name,
    brand: item.brand,
    price: item.price,
    listPrice: item.list_price ?? undefined,
    rating: item.rating,
    reviewCount: item.total_reviews,
    url: item.url,
    imageUrl: item.thumbnail,
    rooms: [],
    styles: [],
    colors: item.variants ?? [],
    materials: [],
    features,
    quickShip: item.is_quick_ship,
    deliveryEstimate: item.est_delivery_date ?? undefined,
    retailerBadge: item.retailer_badge ?? undefined,
    currentVariant: item.current_variant,
  };
}

function matchesColor(product: WayfairProduct, color?: string): boolean {
  if (!color) return true;
  const needle = color.toLowerCase();
  const haystack = [
    product.name,
    product.currentVariant ?? "",
    ...product.colors,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

function applyClientFilters(
  products: WayfairProduct[],
  params: WayfairSearchParams,
): WayfairProduct[] {
  return products.filter((product) => {
    if (params.minPrice !== undefined && product.price < params.minPrice) {
      return false;
    }
    if (params.maxPrice !== undefined && product.price > params.maxPrice) {
      return false;
    }
    if (!matchesColor(product, params.color)) return false;
    return true;
  });
}

async function fetchUnwranglePage(
  search: string,
  page: number,
  apiKey: string,
): Promise<UnwrangleResponse> {
  const url = new URL(UNWRANGLE_API_URL);
  url.searchParams.set("platform", "wayfair_search");
  url.searchParams.set("search", search);
  url.searchParams.set("page", String(page));
  url.searchParams.set("api_key", apiKey);

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error(`Unwrangle API error: HTTP ${response.status}`);
  }

  const data = (await response.json()) as UnwrangleResponse;

  if (!data.success) {
    throw new Error(data.message ?? "Unwrangle API returned success=false");
  }

  return data;
}

export interface LiveWayfairSearchResult {
  products: WayfairProduct[];
  searchUrl: string;
  totalResults: number;
  pagesFetched: number;
}

export async function searchWayfairLive(
  params: WayfairSearchParams,
): Promise<LiveWayfairSearchResult | null> {
  const apiKey = getUnwrangleApiKey();
  if (!apiKey) return null;

  const search = buildLiveSearchQuery(params);
  const maxResults = params.maxResults ?? 6;
  const maxPages = Math.min(2, Math.ceil(maxResults / 6));

  const collected: WayfairProduct[] = [];
  let searchUrl = "";
  let totalResults = 0;
  let pagesFetched = 0;

  for (let page = 1; page <= maxPages; page++) {
    const data = await fetchUnwranglePage(search, page, apiKey);
    pagesFetched = page;
    searchUrl = data.search_url ?? searchUrl;
    totalResults = data.total_results ?? totalResults;

    const mapped = (data.results ?? []).map(mapUnwrangleProduct);
    collected.push(...mapped);

    if ((data.results?.length ?? 0) < 6) break;
    if (collected.length >= maxResults) break;
  }

  const filtered = applyClientFilters(collected, params);
  const sortBy = params.sortBy ?? "relevance";

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "price_low":
        return a.price - b.price;
      case "price_high":
        return b.price - a.price;
      case "rating":
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      default:
        return 0;
    }
  });

  return {
    products: sorted.slice(0, maxResults),
    searchUrl: searchUrl || `https://www.wayfair.com/keyword.php?keyword=${encodeURIComponent(search).replace(/%20/g, "+")}`,
    totalResults,
    pagesFetched,
  };
}
