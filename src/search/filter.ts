import type { ProductOffer, ProductSearchContext } from "../types";

const normalizeText = (text: string) => text.toLowerCase().replace(/\s+/g, "");

const hasExcludedKeyword = (offer: ProductOffer, context: ProductSearchContext) => {
  const text = normalizeText(`${offer.name} ${offer.modelName}`);
  return context.excludedKeywords.some((keyword) => text.includes(normalizeText(keyword)));
};

export const filterComparableProducts = (
  offers: ProductOffer[],
  context: ProductSearchContext,
  minimumScore = 35,
): ProductOffer[] => {
  return offers
    .filter((offer) => !hasExcludedKeyword(offer, context))
    .filter((offer) => offer.price >= context.minReasonablePrice)
    .filter((offer) => (offer.relevanceScore ?? 0) >= minimumScore)
    .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0));
};
