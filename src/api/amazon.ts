import type { ProductOffer } from "../types";

const imageUrl =
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80";

export const searchAmazonProducts = async (keyword: string): Promise<ProductOffer[]> => {
  const normalizedKeyword = keyword.trim() || "検索商品";
  const brand = normalizedKeyword.toLowerCase().includes("nike")
    ? "Nike"
    : normalizedKeyword.toLowerCase().includes("apple") || normalizedKeyword.toLowerCase().includes("airpods") || normalizedKeyword.toLowerCase().includes("iphone")
      ? "Apple"
      : "Generic";

  return [
    {
      id: "amazon-1",
      site: "amazon",
      siteName: "Amazon",
      shopName: "Amazon.co.jp",
      name: `${normalizedKeyword} 標準モデル`,
      brand,
      modelName: normalizedKeyword,
      productType: "main",
      imageUrl,
      price: 23800,
      shippingFee: 0,
      points: 238,
      inStock: true,
      deliveryEstimate: "明日お届け",
      deliveryDays: 1,
      productUrl: "https://www.amazon.co.jp/s",
    },
    {
      id: "amazon-2",
      site: "amazon",
      siteName: "Amazon",
      shopName: "Amazonアウトレット",
      name: `${normalizedKeyword} セール対象モデル`,
      brand,
      modelName: normalizedKeyword,
      productType: "main",
      imageUrl,
      price: 22980,
      shippingFee: 0,
      points: 0,
      inStock: true,
      deliveryEstimate: "1-2日で発送",
      deliveryDays: 2,
      productUrl: "https://www.amazon.co.jp/s",
    },
    {
      id: "amazon-accessory-1",
      site: "amazon",
      siteName: "Amazon",
      shopName: "Amazonマーケットプレイス",
      name: `${normalizedKeyword} ケース カバー`,
      brand,
      modelName: `${normalizedKeyword} ケース`,
      productType: "accessory",
      imageUrl,
      price: 1980,
      shippingFee: 0,
      points: 20,
      inStock: true,
      deliveryEstimate: "明日お届け",
      deliveryDays: 1,
      productUrl: "https://www.amazon.co.jp/s",
    },
  ];
};
