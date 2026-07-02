export type ShoppingSite = "amazon" | "rakuten" | "yahoo";

export type SortMode = "effectivePrice" | "price" | "points" | "delivery";

export type SearchMode = "direct" | "broad";

export type BuyConclusion = "今買ってOK" | "比較してから買い" | "もう少し待ち";

export type ProductType = "main" | "accessory";

export type NormalizedSearch = {
  originalInput: string;
  normalizedQuery: string;
  apiKeyword: string;
  intent: string;
  brand?: string;
  modelNumber?: string;
  excludedKeywords: string[];
  minReasonablePrice: number;
  aiComment: string;
};

export type SearchCandidate = {
  id: string;
  label: string;
  brand: string;
  modelName: string;
  modelNumber?: string;
  searchQuery: string;
  keywords: string[];
  excludedKeywords: string[];
  aiComment: string;
};

export type BroadSearchAnalysis = {
  normalizedCategory: string;
  types: string[];
  brands: string[];
  purposes: string[];
  priceRanges: string[];
  aiComment: string;
};

export type BroadSearchSelection = {
  type: string;
  brand: string;
  purpose: string;
  priceRange: string;
};

export type ProductOffer = {
  id: string;
  site: ShoppingSite;
  siteName: string;
  shopName: string;
  name: string;
  brand: string;
  modelName: string;
  modelNumber?: string;
  productType: ProductType;
  imageUrl: string;
  price: number;
  shippingFee: number;
  points: number;
  inStock: boolean;
  deliveryEstimate: string;
  deliveryDays: number;
  productUrl: string;
  relevanceScore?: number;
};

export type ProductOfferWithEffectivePrice = ProductOffer & {
  effectivePrice: number;
};

export type ComparisonSummary = {
  recommendedSite: string;
  buyTimingScore: number;
  conclusion: BuyConclusion;
  reasons: string[];
  caution: string;
  lowestPriceText: string;
  lowestEffectivePriceText: string;
  pointsFocusedSite: string;
  aiConclusion: string;
};

export type SearchResult = {
  query: string;
  originalInput: string;
  aiSearchComment: string;
  searchLog: SearchLog;
  selectedCandidate: SearchCandidate;
  summary: ComparisonSummary;
  offers: ProductOfferWithEffectivePrice[];
};

export type SearchLog = {
  originalInput: string;
  normalizedKeyword: string;
  apiKeyword: string;
  excludedKeywords: string[];
  fetchedCount: number;
  displayedCount: number;
  siteCounts: Record<ShoppingSite, { fetched: number; displayed: number }>;
  dataSources: Record<ShoppingSite, "api" | "mock">;
};

export type ProductSearchContext = {
  originalInput: string;
  normalizedKeyword: string;
  apiKeyword: string;
  brand?: string;
  modelNumber?: string;
  excludedKeywords: string[];
  minReasonablePrice: number;
};
