import type { BroadSearchAnalysis, BroadSearchSelection } from "../types";

const defaultAnalysis = (input: string): BroadSearchAnalysis => ({
  normalizedCategory: input.trim() || "商品",
  types: ["定番モデル", "コスパ重視", "高機能モデル", "初心者向け", "ギフト向け"],
  brands: ["Amazon", "楽天人気", "Yahoo人気", "有名ブランド", "ノーブランド"],
  purposes: ["普段使い", "安さ重視", "品質重視", "プレゼント", "レビュー重視"],
  priceRanges: ["3,000円以下", "5,000円以下", "10,000円以下", "20,000円以下"],
  aiComment: "大まかなカテゴリとして整理しました。用途と価格帯を選ぶと、比較しやすい検索条件に変換します。",
});

export const analyzeBroadSearch = async (input: string): Promise<BroadSearchAnalysis> => {
  const normalizedInput = input.trim().toLowerCase();

  if (/サンダル|sandal/.test(normalizedInput)) {
    return {
      normalizedCategory: "サンダル",
      types: ["レザーサンダル", "スポーツサンダル", "シャワーサンダル", "グルカサンダル", "コンフォートサンダル"],
      brands: ["Teva", "KEEN", "BIRKENSTOCK", "NIKE", "adidas", "GU", "UNIQLO"],
      purposes: ["普段着", "きれいめ", "アウトドア", "仕事用", "安さ重視", "女子ウケ重視"],
      priceRanges: ["3,000円以下", "5,000円以下", "10,000円以下", "20,000円以下"],
      aiComment:
        "サンダルは用途によって選ぶべき種類が変わります。きれいめならレザーサンダル、歩きやすさならスポーツサンダル、安さ重視ならシャワーサンダルがおすすめです。",
    };
  }

  if (/プロテイン|protein/.test(normalizedInput)) {
    return {
      normalizedCategory: "プロテイン",
      types: ["ホエイプロテイン", "ソイプロテイン", "カゼインプロテイン", "ウェイトゲイナー", "女性向けプロテイン"],
      brands: ["SAVAS", "Myprotein", "DNS", "VALX", "ULTORA", "ビーレジェンド"],
      purposes: ["筋トレ", "ダイエット", "朝食代わり", "味重視", "安さ重視", "成分重視"],
      priceRanges: ["3,000円以下", "5,000円以下", "10,000円以下", "20,000円以下"],
      aiComment: "プロテインは種類、容量、目的で選び方が変わります。まず用途を決めると価格比較がぶれにくくなります。",
    };
  }

  if (/イヤホン|earphone|earbuds|airpods|エアポッズ/.test(normalizedInput)) {
    return {
      normalizedCategory: "イヤホン",
      types: ["完全ワイヤレスイヤホン", "ノイズキャンセリングイヤホン", "有線イヤホン", "スポーツイヤホン", "ゲーミングイヤホン"],
      brands: ["Apple", "Sony", "BOSE", "Anker", "JBL", "Audio-Technica"],
      purposes: ["通勤", "音質重視", "通話重視", "運動用", "安さ重視", "ノイキャン重視"],
      priceRanges: ["5,000円以下", "10,000円以下", "20,000円以下", "30,000円以下"],
      aiComment: "イヤホンは音質、ノイズキャンセリング、通話性能で候補が分かれます。用途を選ぶと比較対象を絞れます。",
    };
  }

  if (/バッグ|bag/.test(normalizedInput)) {
    return {
      normalizedCategory: "バッグ",
      types: ["トートバッグ", "ショルダーバッグ", "リュック", "ビジネスバッグ", "ミニバッグ"],
      brands: ["PORTER", "THE NORTH FACE", "anello", "無印良品", "UNIQLO", "adidas"],
      purposes: ["通勤", "通学", "旅行", "普段使い", "きれいめ", "安さ重視"],
      priceRanges: ["3,000円以下", "5,000円以下", "10,000円以下", "20,000円以下"],
      aiComment: "バッグは用途と容量で選ぶ商品が変わります。使う場面を先に選ぶと比較しやすくなります。",
    };
  }

  if (/スキンケア|洗顔|化粧水|skincare/.test(normalizedInput)) {
    return {
      normalizedCategory: /洗顔/.test(normalizedInput) ? "洗顔" : "スキンケア",
      types: ["洗顔料", "化粧水", "乳液", "美容液", "オールインワン"],
      brands: ["無印良品", "Curel", "ORBIS", "NIVEA", "メラノCC", "MINON"],
      purposes: ["乾燥対策", "脂性肌", "敏感肌", "ニキビ対策", "安さ重視", "時短"],
      priceRanges: ["1,000円以下", "3,000円以下", "5,000円以下", "10,000円以下"],
      aiComment: "スキンケアは肌質と目的で候補が大きく変わります。悩みや価格帯を選んで比較しましょう。",
    };
  }

  if (/モバイルバッテリー|mobile battery|power bank/.test(normalizedInput)) {
    return {
      normalizedCategory: "モバイルバッテリー",
      types: ["10000mAh", "20000mAh", "薄型", "急速充電対応", "MagSafe対応"],
      brands: ["Anker", "CIO", "ELECOM", "UGREEN", "Belkin", "cheero"],
      purposes: ["普段使い", "旅行", "軽さ重視", "大容量", "急速充電", "安さ重視"],
      priceRanges: ["3,000円以下", "5,000円以下", "10,000円以下", "20,000円以下"],
      aiComment: "モバイルバッテリーは容量、重さ、急速充電の有無で選ぶべき商品が変わります。",
    };
  }

  return defaultAnalysis(input);
};

const priceRangeToKeyword = (priceRange: string) => priceRange.replace(/,/g, "").replace("円以下", "円以下");

export const buildBroadSearchKeyword = (
  analysis: BroadSearchAnalysis,
  selection: BroadSearchSelection,
): string => {
  return [
    analysis.normalizedCategory === "サンダル" ? "メンズ" : "",
    selection.brand,
    selection.type,
    selection.purpose,
    priceRangeToKeyword(selection.priceRange),
  ]
    .filter(Boolean)
    .join(" ");
};
