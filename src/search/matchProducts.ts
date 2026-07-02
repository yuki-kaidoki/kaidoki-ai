import type { ProductOffer, SearchCandidate } from "../types";

const normalizeText = (text: string) => text.toLowerCase().replace(/\s+/g, "");

const isAccessory = (offer: ProductOffer, candidate: SearchCandidate) => {
  const text = normalizeText(`${offer.name} ${offer.modelName}`);
  return offer.productType === "accessory" || candidate.excludedKeywords.some((keyword) => text.includes(normalizeText(keyword)));
};

const scoreOffer = (offer: ProductOffer, candidate: SearchCandidate) => {
  const text = normalizeText(`${offer.name} ${offer.brand} ${offer.modelName} ${offer.modelNumber ?? ""}`);
  let score = 0;

  if (normalizeText(offer.brand) === normalizeText(candidate.brand)) score += 4;
  if (text.includes(normalizeText(candidate.modelName))) score += 5;
  if (candidate.modelNumber && text.includes(normalizeText(candidate.modelNumber))) score += 5;

  for (const keyword of candidate.keywords) {
    if (text.includes(normalizeText(keyword))) score += 2;
  }

  return score;
};

export const matchProducts = (candidate: SearchCandidate, offers: ProductOffer[]): ProductOffer[] => {
  const scoredOffers = offers
    .filter((offer) => !isAccessory(offer, candidate))
    .map((offer) => ({ offer, score: scoreOffer(offer, candidate) }))
    .sort((a, b) => b.score - a.score);

  const matchedOffers = scoredOffers.filter(({ score }) => score >= 4).map(({ offer }) => offer);

  if (matchedOffers.length > 0) return matchedOffers;

  return scoredOffers.map(({ offer }) => offer);
};
