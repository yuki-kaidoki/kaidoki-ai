import type { NormalizedSearch } from "../types";

const normalizeInput = (input: string) => input.trim().replace(/\s+/g, " ");

export const normalizeSearch = async (input: string): Promise<NormalizedSearch> => {
  const originalInput = normalizeInput(input);
  const lowerInput = originalInput.toLowerCase();

  if (/airpods|エアポッズ|air pods/.test(lowerInput)) {
    return {
      originalInput,
      normalizedQuery: "Apple AirPods Pro 第2世代 USB-C",
      apiKeyword: "Apple AirPods Pro 第2世代 USB-C",
      intent: "apple-wireless-earphones",
      brand: "Apple",
      excludedKeywords: ["ケース", "カバー", "イヤーピース", "ストラップ", "保護フィルム", "充電器", "ケーブル"],
      minReasonablePrice: 10000,
      aiComment: "AirPodsだけでは候補が多いため、まずは人気のAirPods Pro 第2世代 USB-Cを中心に候補を整理しました。",
    };
  }

  if (/iphone\s?16|アイフォン16|ｉｐｈｏｎｅ１６/.test(lowerInput)) {
    return {
      originalInput,
      normalizedQuery: "Apple iPhone 16",
      apiKeyword: "Apple iPhone 16",
      intent: "apple-smartphone",
      brand: "Apple",
      excludedKeywords: ["ケース", "カバー", "保護フィルム", "フィルム", "充電器", "ケーブル"],
      minReasonablePrice: 50000,
      aiComment: "iPhone16をApple iPhone 16として正規化し、同じ世代の商品を優先できる形にしました。",
    };
  }

  if (/ナイキ|nike/.test(lowerInput) && /サンダル|sandal/.test(lowerInput)) {
    return {
      originalInput,
      normalizedQuery: "Nike メンズ サンダル",
      apiKeyword: "Nike メンズ サンダル",
      intent: "nike-sandals",
      brand: "Nike",
      excludedKeywords: ["キッズ", "レディース", "子供", "女の子", "男の子"],
      minReasonablePrice: 1000,
      aiComment: "ブランド名とカテゴリを分けて理解し、Nikeのサンダル本体を優先して探します。",
    };
  }

  if (/レザー.*サンダル|革.*サンダル|leather.*sandal/.test(lowerInput)) {
    return {
      originalInput,
      normalizedQuery: "メンズ レザーサンダル きれいめ",
      apiKeyword: "メンズ レザーサンダル きれいめ",
      intent: "mens-leather-sandals",
      excludedKeywords: ["キッズ", "レディース", "子供", "女の子", "男の子"],
      minReasonablePrice: 1000,
      aiComment: "レザーサンダルは対象が広いため、まずはメンズ レザーサンダルとして比較しやすい検索語に整えました。",
    };
  }

  if (/サンダル|sandal/.test(lowerInput)) {
    return {
      originalInput,
      normalizedQuery: "メンズ サンダル 人気",
      apiKeyword: "メンズ サンダル 人気",
      intent: "mens-sandals",
      excludedKeywords: ["キッズ", "レディース", "子供", "女の子", "男の子"],
      minReasonablePrice: 800,
      aiComment: "サンダルは対象が広いため、メンズ向けの人気商品に寄せて検索します。",
    };
  }

  if (/プロテイン|protein/.test(lowerInput)) {
    return {
      originalInput,
      normalizedQuery: "ホエイプロテイン 1kg",
      apiKeyword: "ホエイプロテイン 1kg",
      intent: "whey-protein",
      excludedKeywords: ["シェイカー", "スプーン", "サンプル", "お試し", "ケース"],
      minReasonablePrice: 1500,
      aiComment: "プロテインは容量差で価格比較がぶれやすいため、ホエイプロテイン 1kgを基準に候補化しました。",
    };
  }

  return {
    originalInput,
    normalizedQuery: originalInput,
    apiKeyword: originalInput,
    intent: "general-product",
    excludedKeywords: ["ケース", "カバー", "保護フィルム", "フィルム", "充電器", "ケーブル", "アクセサリー"],
    minReasonablePrice: 300,
    aiComment: "入力された商品名をそのまま使い、アクセサリーや関連品を除外しながら比較候補を探します。",
  };
};
