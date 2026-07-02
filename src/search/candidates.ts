import type { NormalizedSearch, SearchCandidate } from "../types";

const candidate = (
  id: string,
  label: string,
  brand: string,
  modelName: string,
  searchQuery: string,
  keywords: string[],
  aiComment: string,
  modelNumber?: string,
): SearchCandidate => ({
  id,
  label,
  brand,
  modelName,
  modelNumber,
  searchQuery,
  keywords,
  excludedKeywords: ["ケース", "カバー", "保護フィルム", "フィルム", "充電器", "ケーブル", "アクセサリー"],
  aiComment,
});

export const recommendCandidates = async (normalized: NormalizedSearch): Promise<SearchCandidate[]> => {
  if (normalized.intent === "apple-wireless-earphones") {
    return [
      candidate(
        "airpods-pro-2-usbc",
        "Apple AirPods Pro 第2世代 USB-C",
        "Apple",
        "AirPods Pro 第2世代 USB-C",
        "Apple AirPods Pro 第2世代 USB-C",
        ["airpods", "pro", "第2世代", "usb-c"],
        "AirPodsだけでは候補が多いため、AirPods Pro 第2世代 USB-Cを最有力候補にしました。",
      ),
      candidate(
        "airpods-4",
        "Apple AirPods 第4世代",
        "Apple",
        "AirPods 第4世代",
        "Apple AirPods 第4世代",
        ["airpods", "第4世代"],
        "現行の通常モデルも比較対象になりやすいため候補に入れています。",
      ),
      candidate(
        "airpods-max",
        "Apple AirPods Max",
        "Apple",
        "AirPods Max",
        "Apple AirPods Max",
        ["airpods", "max"],
        "ヘッドホン型を探している可能性もあるため、AirPods Maxも候補にしました。",
      ),
    ];
  }

  if (normalized.intent === "apple-smartphone") {
    return [
      candidate("iphone-16", "Apple iPhone 16", "Apple", "iPhone 16", "Apple iPhone 16", ["iphone", "16"], "型番世代が一致するApple iPhone 16を優先候補にしました。"),
      candidate("iphone-16-pro", "Apple iPhone 16 Pro", "Apple", "iPhone 16 Pro", "Apple iPhone 16 Pro", ["iphone", "16", "pro"], "Proモデルを探している可能性もあるため候補に入れています。"),
      candidate("iphone-16-plus", "Apple iPhone 16 Plus", "Apple", "iPhone 16 Plus", "Apple iPhone 16 Plus", ["iphone", "16", "plus"], "画面サイズ重視の候補としてPlusも比較候補にしました。"),
    ];
  }

  if (normalized.intent === "mens-leather-sandals") {
    return [
      candidate("mens-leather-sandals", "メンズ レザーサンダル", "Generic", "メンズ レザーサンダル", "メンズ レザーサンダル", ["メンズ", "レザー", "サンダル"], "性別と素材を補って、比較対象をレザーサンダル本体に絞りました。"),
      candidate("mens-leather-slide-sandals", "メンズ レザー シャワーサンダル", "Generic", "メンズ レザー シャワーサンダル", "メンズ レザー シャワーサンダル", ["メンズ", "レザー", "シャワーサンダル"], "形状違いの候補も見つかるため、スライド型を候補にしています。"),
      candidate("mens-leather-sports-sandals", "メンズ レザー スポーツサンダル", "Generic", "メンズ レザー スポーツサンダル", "メンズ レザー スポーツサンダル", ["メンズ", "レザー", "スポーツサンダル"], "歩きやすさ重視の候補としてスポーツサンダルも提示します。"),
    ];
  }

  if (normalized.intent === "nike-sandals") {
    return [
      candidate("nike-calm-sandals", "Nike Calm メンズサンダル", "Nike", "Calm メンズサンダル", "Nike Calm メンズサンダル", ["nike", "calm", "サンダル"], "Nikeのサンダル本体として定番候補を優先しました。"),
      candidate("nike-victori-one", "Nike Victori One サンダル", "Nike", "Victori One サンダル", "Nike Victori One サンダル", ["nike", "victori", "one", "サンダル"], "価格比較しやすい定番モデルも候補に入れました。"),
      candidate("nike-air-max-sandal", "Nike Air Max サンダル", "Nike", "Air Max サンダル", "Nike Air Max サンダル", ["nike", "air", "max", "サンダル"], "クッション性重視の候補としてAir Max系も提示します。"),
    ];
  }

  if (normalized.intent === "whey-protein") {
    return [
      candidate("whey-protein-1kg", "ホエイプロテイン 1kg", "Generic", "ホエイプロテイン 1kg", "ホエイプロテイン 1kg", ["ホエイ", "プロテイン", "1kg"], "容量差をそろえるため、1kg前後の商品を優先します。"),
      candidate("whey-protein-chocolate-1kg", "ホエイプロテイン チョコ味 1kg", "Generic", "ホエイプロテイン チョコ味 1kg", "ホエイプロテイン チョコ味 1kg", ["ホエイ", "プロテイン", "チョコ", "1kg"], "味の指定がない場合に選ばれやすいチョコ味も候補にしました。"),
      candidate("soy-protein-1kg", "ソイプロテイン 1kg", "Generic", "ソイプロテイン 1kg", "ソイプロテイン 1kg", ["ソイ", "プロテイン", "1kg"], "植物性を探している可能性もあるため、ソイも候補に入れています。"),
    ];
  }

  return [
    candidate("general-main", normalized.normalizedQuery, "Generic", normalized.normalizedQuery, normalized.normalizedQuery, normalized.normalizedQuery.split(" "), "入力語に最も近い商品本体を優先して比較します。"),
    candidate("general-value", `${normalized.normalizedQuery} 送料無料`, "Generic", `${normalized.normalizedQuery} 送料無料`, `${normalized.normalizedQuery} 送料無料`, normalized.normalizedQuery.split(" "), "送料込みで比較しやすい候補も確認します。"),
    candidate("general-official", `${normalized.normalizedQuery} 公式`, "Generic", `${normalized.normalizedQuery} 公式`, `${normalized.normalizedQuery} 公式`, normalized.normalizedQuery.split(" "), "ブランド公式や正規品表記がある商品を優先する候補です。"),
  ];
};
