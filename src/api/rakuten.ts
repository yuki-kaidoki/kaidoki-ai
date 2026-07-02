import type { ProductOffer } from "../types";

const imageUrl =
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80";

type RakutenItem = {
  itemName?: string;
  itemPrice?: number;
  itemUrl?: string;
  mediumImageUrls?: Array<{ imageUrl?: string } | string>;
  availability?: number;
  postageFlag?: number;
  pointRate?: number;
  shopName?: string;
  shopCode?: string;
};

type RakutenResponse = {
  items?: RakutenItem[];
};

const getBrandFromKeyword = (keyword: string) => {
  const lowerKeyword = keyword.toLowerCase();

  if (lowerKeyword.includes("nike")) return "Nike";
  if (lowerKeyword.includes("apple") || lowerKeyword.includes("airpods") || lowerKeyword.includes("iphone")) return "Apple";

  return "Generic";
};

const getImageUrl = (item: RakutenItem) => {
  const firstImage = item.mediumImageUrls?.[0];

  if (typeof firstImage === "string") return firstImage;

  return firstImage?.imageUrl ?? imageUrl;
};

const createMockRakutenProducts = (keyword: string): ProductOffer[] => {
  const normalizedKeyword = keyword.trim() || "検索商品";
  const brand = getBrandFromKeyword(normalizedKeyword);

  return [
    {
      id: "rakuten-1",
      site: "rakuten",
      siteName: "楽天市場",
      shopName: "楽天ビック",
      name: `${normalizedKeyword} ポイント高還元モデル`,
      brand,
      modelName: normalizedKeyword,
      productType: "main",
      imageUrl,
      price: 24800,
      shippingFee: 0,
      points: 2480,
      inStock: true,
      deliveryEstimate: "2-4日で発送",
      deliveryDays: 3,
      productUrl: "https://search.rakuten.co.jp/search/mall/",
    },
    {
      id: "rakuten-2",
      site: "rakuten",
      siteName: "楽天市場",
      shopName: "Joshin web 楽天市場店",
      name: `${normalizedKeyword} 送料無料セット`,
      brand,
      modelName: normalizedKeyword,
      productType: "main",
      imageUrl,
      price: 23980,
      shippingFee: 0,
      points: 720,
      inStock: true,
      deliveryEstimate: "1-3日で発送",
      deliveryDays: 2,
      productUrl: "https://search.rakuten.co.jp/search/mall/",
    },
    {
      id: "rakuten-accessory-1",
      site: "rakuten",
      siteName: "楽天市場",
      shopName: "スマホアクセ専門店",
      name: `${normalizedKeyword} 保護フィルム 2枚セット`,
      brand,
      modelName: `${normalizedKeyword} 保護フィルム`,
      productType: "accessory",
      imageUrl,
      price: 1280,
      shippingFee: 250,
      points: 120,
      inStock: true,
      deliveryEstimate: "3-5日で発送",
      deliveryDays: 4,
      productUrl: "https://search.rakuten.co.jp/search/mall/",
    },
  ];
};

const mapRakutenItem = (item: RakutenItem, index: number, keyword: string): ProductOffer => {
  const price = item.itemPrice ?? 0;
  const pointRate = item.pointRate ?? 1;

  return {
    id: `rakuten-api-${index}`,
    site: "rakuten",
    siteName: "楽天市場",
    shopName: item.shopName ?? item.shopCode ?? "楽天市場ショップ",
    name: item.itemName ?? keyword,
    brand: getBrandFromKeyword(`${item.itemName ?? ""} ${keyword}`),
    modelName: keyword,
    productType: "main",
    imageUrl: getImageUrl(item),
    price,
    shippingFee: item.postageFlag === 0 ? 0 : 0,
    points: Math.floor(price * (pointRate / 100)),
    inStock: item.availability !== 0,
    deliveryEstimate: "ショップで確認",
    deliveryDays: 3,
    productUrl: item.itemUrl ?? "https://search.rakuten.co.jp/search/mall/",
  };
};

export const searchRakutenProducts = async (keyword: string): Promise<ProductOffer[]> => {
  const applicationId = import.meta.env.VITE_RAKUTEN_APPLICATION_ID;
  const accessKey = import.meta.env.VITE_RAKUTEN_ACCESS_KEY;

  if (!applicationId || !accessKey) {
    return createMockRakutenProducts(keyword);
  }

  const params = new URLSearchParams({
    applicationId,
    accessKey,
    keyword,
    format: "json",
    formatVersion: "2",
    hits: "10",
    availability: "1",
    imageFlag: "1",
    sort: "+itemPrice",
  });

  const response = await fetch(`https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701?${params}`);

  if (!response.ok) {
    throw new Error(`楽天市場APIの検索に失敗しました: ${response.status}`);
  }

  const data = (await response.json()) as RakutenResponse;

  return (data.items ?? []).map((item, index) => mapRakutenItem(item, index, keyword));
};
