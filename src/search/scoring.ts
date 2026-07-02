import type { ProductOffer, ProductSearchContext } from "../types";

const normalizeText = (text: string) => text.toLowerCase().replace(/\s+/g, "");

const tokenize = (keyword: string) =>
  keyword
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);

const containsExcludedKeyword = (offer: ProductOffer, context: ProductSearchContext) => {
  const text = normalizeText(`${offer.name} ${offer.modelName}`);
  return context.excludedKeywords.some((keyword) => text.includes(normalizeText(keyword)));
};

export const scoreProduct = (offer: ProductOffer, context: ProductSearchContext) => {
  const text = normalizeText(`${offer.name} ${offer.brand} ${offer.modelName} ${offer.modelNumber ?? ""}`);
  let score = 0;

  for (const token of tokenize(context.apiKeyword)) {
    if (text.includes(normalizeText(token))) score += 8;
  }

  if (context.brand && normalizeText(offer.brand) === normalizeText(context.brand)) score += 18;
  if (context.modelNumber && text.includes(normalizeText(context.modelNumber))) score += 18;
  if (!containsExcludedKeyword(offer, context)) score += 18;
  if (offer.price >= context.minReasonablePrice) score += 12;
  if (offer.imageUrl) score += 8;
  if (Number.isFinite(offer.shippingFee)) score += 6;
  if (offer.inStock) score += 4;

  if (offer.price > 0 && offer.price < context.minReasonablePrice) score -= 25;
  if (containsExcludedKeyword(offer, context)) score -= 80;

  return Math.max(0, Math.min(100, score));
};

export const scoreProducts = (offers: ProductOffer[], context: ProductSearchContext): ProductOffer[] => {
  return offers.map((offer) => ({
    ...offer,
    relevanceScore: scoreProduct(offer, context),
  }));
};
