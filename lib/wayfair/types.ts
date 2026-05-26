export type WayfairRoom =
  | "living room"
  | "bedroom"
  | "dining room"
  | "office"
  | "outdoor"
  | "kitchen"
  | "bathroom";

export type WayfairSortBy = "relevance" | "price_low" | "price_high" | "rating";

export interface WayfairProduct {
  id: string;
  name: string;
  brand: string;
  price: number;
  listPrice?: number;
  rating: number;
  reviewCount: number;
  url: string;
  imageUrl: string;
  rooms: WayfairRoom[];
  styles: string[];
  colors: string[];
  materials: string[];
  dimensions?: string;
  features: string[];
  quickShip?: boolean;
  deliveryEstimate?: string;
  retailerBadge?: string;
  currentVariant?: string;
}

export interface WayfairSearchParams {
  query: string;
  room?: WayfairRoom;
  style?: string;
  color?: string;
  material?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: WayfairSortBy;
  maxResults?: number;
}

export interface WayfairSearchResult {
  query: string;
  appliedFilters: Record<string, string | number | boolean>;
  searchUrl: string;
  totalMatches: number;
  products: WayfairProduct[];
  source: "live" | "catalog";
  note: string;
}
