import type { ComparisonSummary, ProductOffer, ProductOfferWithEffectivePrice, SortMode } from "./types";

const calculateEffectivePrice = (offer: ProductOffer) => offer.price + offer.shippingFee - offer.points;

export const enrichOffers = (offers: ProductOffer[]): ProductOfferWithEffectivePrice[] => {
  return offers.map((offer) => ({
    ...offer,
    effectivePrice: calculateEffectivePrice(offer),
  }));
};

export const sortOffers = (
  offers: ProductOfferWithEffectivePrice[],
  sortMode: SortMode,
): ProductOfferWithEffectivePrice[] => {
  const sortedOffers = [...offers];

  if (sortMode === "price") {
    return sortedOffers.sort((a, b) => a.price - b.price);
  }

  if (sortMode === "points") {
    return sortedOffers.sort((a, b) => b.points - a.points);
  }

  if (sortMode === "delivery") {
    return sortedOffers.sort((a, b) => a.deliveryDays - b.deliveryDays);
  }

  return sortedOffers.sort((a, b) => a.effectivePrice - b.effectivePrice);
};

export const createComparisonSummary = (offers: ProductOfferWithEffectivePrice[]): ComparisonSummary => {
  const sortedByEffectivePrice = sortOffers(offers, "effectivePrice");
  const sortedByPrice = sortOffers(offers, "price");
  const sortedByPoints = sortOffers(offers, "points");
  const sortedByDelivery = sortOffers(offers, "delivery");
  const bestOffer = sortedByEffectivePrice[0];
  const lowestPriceOffer = sortedByPrice[0];
  const pointsOffer = sortedByPoints[0];
  const fastestOffer = sortedByDelivery[0];
  const secondBestOffer = sortedByEffectivePrice[1];
  const priceGap = secondBestOffer ? secondBestOffer.effectivePrice - bestOffer.effectivePrice : 0;
  const maxPoints = Math.max(...offers.map((offer) => offer.points));
  const score = Math.min(100, Math.max(0, 72 + Math.min(18, Math.round(priceGap / 150)) + (bestOffer.shippingFee === 0 ? 5 : 0)));

  const conclusion =
    score >= 86 ? "今買ってOK" : score >= 65 ? "比較してから買い" : "もう少し待ち";

  return {
    recommendedSite: bestOffer.siteName,
    buyTimingScore: score,
    conclusion,
    reasons: [
      `${bestOffer.siteName}の実質価格が${bestOffer.effectivePrice.toLocaleString("ja-JP")}円で最安です。`,
      priceGap > 0
        ? `次点との差は${priceGap.toLocaleString("ja-JP")}円あり、価格面の優位性があります。`
        : "上位商品の実質価格差が小さいため、配送条件や在庫も見て判断できます。",
      maxPoints > 0
        ? `最大ポイント還元は${maxPoints.toLocaleString("ja-JP")}円相当で、実質価格に大きく影響します。`
        : "ポイント還元が少ないため、表示価格と送料を中心に比較できます。",
    ],
    caution: "ポイント還元はキャンペーン条件や会員ランクで変わるため、購入前に各サイトの最終支払額を確認してください。",
    lowestPriceText: `${lowestPriceOffer.siteName} ${lowestPriceOffer.price.toLocaleString("ja-JP")}円`,
    lowestEffectivePriceText: `${bestOffer.siteName} ${bestOffer.effectivePrice.toLocaleString("ja-JP")}円`,
    pointsFocusedSite: pointsOffer.siteName,
    aiConclusion: `急ぎなら${fastestOffer.siteName}、ポイント込みなら${bestOffer.siteName}がおすすめです。`,
  };
};
