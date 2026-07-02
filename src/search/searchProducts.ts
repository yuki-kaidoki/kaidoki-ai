import { searchAllProducts } from "../api";
import type { ProductOffer, ProductSearchContext, SearchCandidate, SearchLog } from "../types";
import { filterComparableProducts } from "./filter";
import { normalizeSearch } from "./normalize";
import { scoreProducts } from "./scoring";

const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean)));

const createSiteCounts = (fetchedOffers: ProductOffer[], displayedOffers: ProductOffer[]): SearchLog["siteCounts"] => ({
  amazon: {
    fetched: fetchedOffers.filter((offer) => offer.site === "amazon").length,
    displayed: displayedOffers.filter((offer) => offer.site === "amazon").length,
  },
  rakuten: {
    fetched: fetchedOffers.filter((offer) => offer.site === "rakuten").length,
    displayed: displayedOffers.filter((offer) => offer.site === "rakuten").length,
  },
  yahoo: {
    fetched: fetchedOffers.filter((offer) => offer.site === "yahoo").length,
    displayed: displayedOffers.filter((offer) => offer.site === "yahoo").length,
  },
});

export const searchComparableProducts = async ({
  originalInput,
  candidate,
}: {
  originalInput: string;
  candidate?: SearchCandidate;
}) => {
  const normalized = await normalizeSearch(originalInput);
  const context: ProductSearchContext = {
    originalInput: normalized.originalInput,
    normalizedKeyword: normalized.normalizedQuery,
    apiKeyword: candidate?.searchQuery ?? normalized.apiKeyword,
    brand: candidate?.brand !== "Generic" ? candidate?.brand : normalized.brand,
    modelNumber: candidate?.modelNumber ?? normalized.modelNumber,
    excludedKeywords: unique([...(normalized.excludedKeywords ?? []), ...(candidate?.excludedKeywords ?? [])]),
    minReasonablePrice: normalized.minReasonablePrice,
  };

  const { offers: fetchedOffers, dataSources } = await searchAllProducts(context.apiKeyword);
  const scoredOffers = scoreProducts(fetchedOffers, context);
  const displayedOffers = filterComparableProducts(scoredOffers, context);

  const log: SearchLog = {
    originalInput: context.originalInput,
    normalizedKeyword: context.normalizedKeyword,
    apiKeyword: context.apiKeyword,
    excludedKeywords: context.excludedKeywords,
    fetchedCount: fetchedOffers.length,
    displayedCount: displayedOffers.length,
    siteCounts: createSiteCounts(fetchedOffers, displayedOffers),
    dataSources,
  };

  return {
    context,
    offers: displayedOffers,
    log,
    normalized,
  };
};
