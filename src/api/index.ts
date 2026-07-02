import type { ProductOffer } from "../types";
import { searchAmazonProducts } from "./amazon";
import { searchRakutenProducts } from "./rakuten";
import { searchYahooProducts } from "./yahoo";

export type ProductSearchProvider = (keyword: string) => Promise<ProductOffer[]>;

export const searchAllProducts = async (keyword: string): Promise<{
  offers: ProductOffer[];
  dataSources: {
    amazon: "api" | "mock";
    rakuten: "api" | "mock";
    yahoo: "api" | "mock";
  };
}> => {
  const [amazon, rakuten, yahoo] = await Promise.all([
    searchAmazonProducts(keyword),
    searchRakutenProducts(keyword),
    searchYahooProducts(keyword),
  ]);

  return {
    offers: [...amazon, ...rakuten, ...yahoo],
    dataSources: {
      amazon: "mock",
      rakuten:
        import.meta.env.VITE_RAKUTEN_APPLICATION_ID && import.meta.env.VITE_RAKUTEN_ACCESS_KEY ? "api" : "mock",
      yahoo: import.meta.env.VITE_YAHOO_CLIENT_ID ? "api" : "mock",
    },
  };
};
