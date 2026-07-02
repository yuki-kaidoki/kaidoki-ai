import type { ProductOffer } from "../types";

const imageUrl =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80";

type YahooItem = {
  name?: string;
  url?: string;
  inStock?: boolean;
  price?: number;
  image?: {
    medium?: string;
  };
  exImage?: {
    url?: string;
  };
  point?: {
    amount?: number;
    bonusAmount?: number;
    lyLimitedBonusAmount?: number;
    premiumAmount?: number;
    premiumBonusAmount?: number;
    lyLimitedPremiumBonusAmount?: number;
  };
  shipping?: {
    code?: number;
    name?: string;
  };
  brand?: {
    name?: string;
  };
  seller?: {
    name?: string;
  };
  delivery?: {
    day?: number | null;
  };
};

type YahooResponse = {
  hits?: YahooItem[];
};

const getBrandFromKeyword = (keyword: string) => {
  const lowerKeyword = keyword.toLowerCase();

  if (lowerKeyword.includes("nike")) return "Nike";
  if (lowerKeyword.includes("apple") || lowerKeyword.includes("airpods") || lowerKeyword.includes("iphone")) return "Apple";

  return "Generic";
};

const getYahooPoints = (item: YahooItem) => {
  const point = item.point;

  if (!point) return 0;

  return Math.max(
    point.amount ?? 0,
    point.bonusAmount ?? 0,
    point.lyLimitedBonusAmount ?? 0,
    point.premiumAmount ?? 0,
    point.premiumBonusAmount ?? 0,
    point.lyLimitedPremiumBonusAmount ?? 0,
  );
};

const getDeliveryEstimate = (day?: number | null) => {
  if (day === 0) return "きょうつく";
  if (day === 1) return "あすつく";
  if (day === 2) return "翌々日配送";

  return "ショップで確認";
};

const createMockYahooProducts = (keyword: string): ProductOffer[] => {
  const normalizedKeyword = keyword.trim() || "検索商品";
  const brand = getBrandFromKeyword(normalizedKeyword);

  return [
    {
      id: "yahoo-1",
      site: "yahoo",
      siteName: "Yahooショッピング",
      shopName: "ヤマダデンキ Yahoo!店",
      name: `${normalizedKeyword} クーポン対象商品`,
      brand,
      modelName: normalizedKeyword,
      productType: "main",
      imageUrl,
      price: 24400,
      shippingFee: 550,
      points: 1800,
      inStock: true,
      deliveryEstimate: "2日以内に発送",
      deliveryDays: 2,
      productUrl: "https://shopping.yahoo.co.jp/search",
    },
    {
      id: "yahoo-2",
      site: "yahoo",
      siteName: "Yahooショッピング",
      shopName: "PayPayモール家電館",
      name: `${normalizedKeyword} 即日配送モデル`,
      brand,
      modelName: normalizedKeyword,
      productType: "main",
      imageUrl,
      price: 23100,
      shippingFee: 800,
      points: 462,
      inStock: false,
      deliveryEstimate: "入荷後発送",
      deliveryDays: 7,
      productUrl: "https://shopping.yahoo.co.jp/search",
    },
    {
      id: "yahoo-accessory-1",
      site: "yahoo",
      siteName: "Yahooショッピング",
      shopName: "モバイルアクセサリー館",
      name: `${normalizedKeyword} 充電器 ケーブルセット`,
      brand,
      modelName: `${normalizedKeyword} 充電器`,
      productType: "accessory",
      imageUrl,
      price: 2580,
      shippingFee: 0,
      points: 260,
      inStock: true,
      deliveryEstimate: "翌々日お届け",
      deliveryDays: 2,
      productUrl: "https://shopping.yahoo.co.jp/search",
    },
  ];
};

const mapYahooItem = (item: YahooItem, index: number, keyword: string): ProductOffer => {
  const deliveryDay = item.delivery?.day ?? null;

  return {
    id: `yahoo-api-${index}`,
    site: "yahoo",
    siteName: "Yahooショッピング",
    shopName: item.seller?.name ?? "Yahooショッピングストア",
    name: item.name ?? keyword,
    brand: item.brand?.name ?? getBrandFromKeyword(`${item.name ?? ""} ${keyword}`),
    modelName: keyword,
    productType: "main",
    imageUrl: item.exImage?.url ?? item.image?.medium ?? imageUrl,
    price: item.price ?? 0,
    shippingFee: item.shipping?.code === 2 ? 0 : 0,
    points: getYahooPoints(item),
    inStock: item.inStock ?? true,
    deliveryEstimate: getDeliveryEstimate(deliveryDay),
    deliveryDays: deliveryDay ?? 4,
    productUrl: item.url ?? "https://shopping.yahoo.co.jp/search",
  };
};

export const searchYahooProducts = async (keyword: string): Promise<ProductOffer[]> => {
  const appId = import.meta.env.VITE_YAHOO_CLIENT_ID;

  if (!appId) {
    return createMockYahooProducts(keyword);
  }

  const params = new URLSearchParams({
    appid: appId,
    query: keyword,
    results: "10",
    image_size: "300",
    sort: "+price",
    condition: "new",
  });

  const response = await fetch(`https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?${params}`);

  if (!response.ok) {
    throw new Error(`YahooショッピングAPIの検索に失敗しました: ${response.status}`);
  }

  const data = (await response.json()) as YahooResponse;

  return (data.hits ?? []).map((item, index) => mapYahooItem(item, index, keyword));
};
