import { StrictMode, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { createComparisonSummary, enrichOffers, sortOffers } from "./comparison";
import {
  analyzeBroadSearch,
  buildBroadSearchKeyword,
  normalizeSearch,
  recommendCandidates,
  searchComparableProducts,
} from "./search";
import type {
  BroadSearchAnalysis,
  BroadSearchSelection,
  NormalizedSearch,
  ProductOfferWithEffectivePrice,
  SearchCandidate,
  SearchMode,
  SearchResult,
  SortMode,
} from "./types";
import "./styles.css";

const sortOptions: { value: SortMode; label: string }[] = [
  { value: "effectivePrice", label: "実質価格順" },
  { value: "price", label: "価格順" },
  { value: "points", label: "ポイント順" },
  { value: "delivery", label: "配送が早い順" },
];

const emptySelection: BroadSearchSelection = {
  type: "",
  brand: "",
  purpose: "",
  priceRange: "",
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const extractKeywordFromUrl = (url: string) => {
  try {
    const parsedUrl = new URL(url);
    const keyword =
      parsedUrl.searchParams.get("k") ??
      parsedUrl.searchParams.get("keyword") ??
      parsedUrl.searchParams.get("p") ??
      parsedUrl.searchParams.get("query") ??
      "";

    return decodeURIComponent(keyword.replace(/\+/g, " ")).trim();
  } catch {
    return "";
  }
};

const createSyntheticCandidate = (label: string, searchQuery: string, comment: string): SearchCandidate => ({
  id: `synthetic-${searchQuery}`,
  label,
  brand: "Generic",
  modelName: label,
  searchQuery,
  keywords: searchQuery.split(/\s+/).filter(Boolean),
  excludedKeywords: ["ケース", "カバー", "保護フィルム", "フィルム", "充電器", "ケーブル", "アクセサリー"],
  aiComment: comment,
});

function App() {
  const [mode, setMode] = useState<SearchMode>("direct");
  const [keyword, setKeyword] = useState("AirPods");
  const [urlInput, setUrlInput] = useState("");
  const [broadInput, setBroadInput] = useState("サンダル");
  const [sortMode, setSortMode] = useState<SortMode>("effectivePrice");
  const [normalizedSearch, setNormalizedSearch] = useState<NormalizedSearch | null>(null);
  const [candidates, setCandidates] = useState<SearchCandidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState("");
  const [broadAnalysis, setBroadAnalysis] = useState<BroadSearchAnalysis | null>(null);
  const [broadSelection, setBroadSelection] = useState<BroadSearchSelection>(emptySelection);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");
  const [loadingMessage, setLoadingMessage] = useState("");

  const isLoading = Boolean(loadingMessage);
  const broadReady = Boolean(
    broadAnalysis && broadSelection.type && broadSelection.brand && broadSelection.purpose && broadSelection.priceRange,
  );

  const sortedOffers = useMemo(() => {
    if (!result) return [];
    return sortOffers(result.offers, sortMode);
  }, [result, sortMode]);

  const bestOfferId = useMemo(() => {
    if (!result) return "";
    return sortOffers(result.offers, "effectivePrice")[0]?.id ?? "";
  }, [result]);

  const lowestPriceOfferId = useMemo(() => {
    if (!result) return "";
    return sortOffers(result.offers, "price")[0]?.id ?? "";
  }, [result]);

  const clearSearchState = () => {
    setResult(null);
    setCandidates([]);
    setNormalizedSearch(null);
    setSelectedCandidateId("");
    setError("");
  };

  const handleModeChange = (nextMode: SearchMode) => {
    setMode(nextMode);
    clearSearchState();
    setBroadAnalysis(null);
    setBroadSelection(emptySelection);
  };

  const handleDirectSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const urlKeyword = urlInput.trim() ? extractKeywordFromUrl(urlInput) : "";
    const searchInput = (urlKeyword || keyword).trim();

    if (!searchInput) {
      setError("商品名、キーワード、または検索URLを入力してください。");
      return;
    }

    setResult(null);
    setSelectedCandidateId("");
    setLoadingMessage("AIが商品を理解しています...");
    const normalized = await normalizeSearch(searchInput);
    setNormalizedSearch(normalized);

    await wait(450);
    setLoadingMessage("候補を探しています...");
    const nextCandidates = await recommendCandidates(normalized);
    setCandidates(nextCandidates);

    await wait(450);
    setLoadingMessage("");
  };

  const handleBroadAnalyze = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!broadInput.trim()) {
      setError("相談したいカテゴリを入力してください。");
      return;
    }

    clearSearchState();
    setBroadSelection(emptySelection);
    setLoadingMessage("AIが商品を理解しています...");

    const analysis = await analyzeBroadSearch(broadInput);
    await wait(500);
    setBroadAnalysis(analysis);
    setLoadingMessage("");
  };

  const compareCandidate = async (candidate: SearchCandidate, normalized = normalizedSearch) => {
    const source = normalized ?? {
      originalInput: candidate.label,
      normalizedQuery: candidate.searchQuery,
      apiKeyword: candidate.searchQuery,
      intent: "manual-candidate",
      brand: candidate.brand !== "Generic" ? candidate.brand : undefined,
      modelNumber: candidate.modelNumber,
      excludedKeywords: candidate.excludedKeywords,
      minReasonablePrice: 300,
      aiComment: "選択された条件を比較用キーワードとして整理しました。",
    };

    try {
      setError("");
      setSelectedCandidateId(candidate.id);
      setLoadingMessage("価格を比較しています...");

      const searchResult = await searchComparableProducts({
        originalInput: source.originalInput,
        candidate,
      });
      const offers = enrichOffers(searchResult.offers);

      if (offers.length === 0) {
        setResult(null);
        setError("条件に合う商品が見つかりませんでした。キーワードや条件を変えて試してください。");
        return;
      }

      await wait(450);
      setResult({
        query: candidate.searchQuery,
        originalInput: source.originalInput,
        selectedCandidate: candidate,
        aiSearchComment: `${source.aiComment} ${candidate.aiComment} relevanceScoreが低い商品と除外キーワードを含む商品は表示しません。`,
        searchLog: searchResult.log,
        offers,
        summary: createComparisonSummary(offers),
      });
    } catch (searchError) {
      setResult(null);
      setError(searchError instanceof Error ? searchError.message : "商品検索に失敗しました。");
    } finally {
      setLoadingMessage("");
    }
  };

  const compareBroadSelection = async () => {
    if (!broadAnalysis || !broadReady) {
      setError("種類、メーカー、用途、価格帯を選んでください。");
      return;
    }

    const searchKeyword = buildBroadSearchKeyword(broadAnalysis, broadSelection);
    const label = `${broadSelection.brand} ${broadSelection.type} ${broadSelection.purpose} ${broadSelection.priceRange}`;
    const candidate = createSyntheticCandidate(
      label,
      searchKeyword,
      `${broadAnalysis.normalizedCategory}を、選択された種類・メーカー・用途・価格帯で比較します。`,
    );

    await compareCandidate(candidate, {
      originalInput: broadInput,
      normalizedQuery: searchKeyword,
      apiKeyword: searchKeyword,
      intent: "broad-advice",
      brand: broadSelection.brand,
      excludedKeywords: candidate.excludedKeywords,
      minReasonablePrice: 300,
      aiComment: `${broadAnalysis.aiComment} 生成キーワードは「${searchKeyword}」です。`,
    });
  };

  return (
    <main className="min-h-screen bg-white px-4 py-6 text-slate-900 sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <header className="py-2">
          <p className="text-sm font-semibold text-emerald-700">AI商品コンシェルジュ</p>
          <h1 className="mt-1 text-3xl font-bold tracking-normal text-slate-950">カイドキAI</h1>
          <p className="mt-2 max-w-2xl text-base leading-7 text-slate-600">
            商品名で直接探すことも、ざっくり相談して種類・メーカー・用途から比較することもできます。
          </p>
        </header>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="grid grid-cols-2 gap-2">
            <ModeButton active={mode === "direct"} label="商品名で探す" onClick={() => handleModeChange("direct")} />
            <ModeButton active={mode === "broad"} label="ざっくり相談する" onClick={() => handleModeChange("broad")} />
          </div>

          {mode === "direct" ? (
            <DirectSearchForm
              error={error}
              isLoading={isLoading}
              keyword={keyword}
              urlInput={urlInput}
              onKeywordChange={setKeyword}
              onUrlChange={setUrlInput}
              onSubmit={handleDirectSearch}
            />
          ) : (
            <BroadSearchForm
              error={error}
              input={broadInput}
              isLoading={isLoading}
              onInputChange={setBroadInput}
              onSubmit={handleBroadAnalyze}
            />
          )}
        </section>

        {loadingMessage && <LoadingCard message={loadingMessage} />}

        {mode === "direct" && normalizedSearch && candidates.length > 0 && (
          <CandidateSection
            candidates={candidates}
            normalizedSearch={normalizedSearch}
            selectedCandidateId={selectedCandidateId}
            isLoading={isLoading}
            onSelect={compareCandidate}
          />
        )}

        {mode === "broad" && broadAnalysis && (
          <BroadAdvisorSection
            analysis={broadAnalysis}
            selection={broadSelection}
            isLoading={isLoading}
            onSelectionChange={setBroadSelection}
            onCompare={compareBroadSelection}
          />
        )}

        {result ? (
          <>
            <ComparisonSection
              bestOfferId={bestOfferId}
              lowestPriceOfferId={lowestPriceOfferId}
              offers={sortedOffers}
              result={result}
              sortMode={sortMode}
              onSortModeChange={setSortMode}
            />
            <AiComment result={result} />
            <SearchLogPanel result={result} />
          </>
        ) : (
          <section className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-sm leading-7 text-slate-600">
            商品名で探すか、ざっくり相談して条件を選ぶと、比較結果がここに表示されます。
          </section>
        )}
      </div>
    </main>
  );
}

function ModeButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-lg border px-3 text-sm font-black transition ${
        active ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-700"
      }`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function DirectSearchForm({
  keyword,
  urlInput,
  error,
  isLoading,
  onKeywordChange,
  onUrlChange,
  onSubmit,
}: {
  keyword: string;
  urlInput: string;
  error: string;
  isLoading: boolean;
  onKeywordChange: (value: string) => void;
  onUrlChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="mt-5 flex flex-col gap-4" onSubmit={onSubmit}>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-bold text-slate-800">探したい商品</span>
        <input
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-base outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          placeholder="例：AirPods、エアポッズ、iPhone16、プロテイン"
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-bold text-slate-800">商品URL・検索URL</span>
        <input
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-base outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          placeholder="Amazon・楽天・Yahooの検索URLも入力できます"
          value={urlInput}
          onChange={(event) => onUrlChange(event.target.value)}
        />
      </label>
      {error && <p className="rounded-md bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
      <button
        type="submit"
        className="min-h-14 rounded-lg bg-emerald-600 px-5 text-lg font-bold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:bg-emerald-300"
        disabled={isLoading}
      >
        AIに商品を探してもらう
      </button>
    </form>
  );
}

function BroadSearchForm({
  input,
  error,
  isLoading,
  onInputChange,
  onSubmit,
}: {
  input: string;
  error: string;
  isLoading: boolean;
  onInputChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="mt-5 flex flex-col gap-4" onSubmit={onSubmit}>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-bold text-slate-800">ざっくり相談したいカテゴリ</span>
        <input
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-base outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
          placeholder="例：サンダル、プロテイン、イヤホン、バッグ、スキンケア"
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
        />
      </label>
      {error && <p className="rounded-md bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
      <button
        type="submit"
        className="min-h-14 rounded-lg bg-emerald-600 px-5 text-lg font-bold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:bg-emerald-300"
        disabled={isLoading}
      >
        AIに整理してもらう
      </button>
    </form>
  );
}

function LoadingCard({ message }: { message: string }) {
  return (
    <section className="rounded-lg border border-emerald-100 bg-emerald-50 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="h-3 w-3 animate-pulse rounded-full bg-emerald-600" />
        <p className="text-base font-bold text-emerald-800">{message}</p>
      </div>
    </section>
  );
}

function CandidateSection({
  candidates,
  normalizedSearch,
  selectedCandidateId,
  isLoading,
  onSelect,
}: {
  candidates: SearchCandidate[];
  normalizedSearch: NormalizedSearch;
  selectedCandidateId: string;
  isLoading: boolean;
  onSelect: (candidate: SearchCandidate) => void;
}) {
  return (
    <section className="rounded-lg border border-sky-100 bg-sky-50 p-4 shadow-sm sm:p-6">
      <p className="text-sm font-bold text-sky-700">AIが理解した商品</p>
      <h2 className="mt-1 text-2xl font-black text-slate-950">{normalizedSearch.normalizedQuery}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-700">{normalizedSearch.aiComment}</p>
      <div className="mt-5">
        <h3 className="text-base font-bold text-slate-950">AIが見つけた候補</h3>
        <div className="mt-3 grid gap-3">
          {candidates.map((candidate, index) => (
            <ChoiceButton
              key={candidate.id}
              active={selectedCandidateId === candidate.id}
              disabled={isLoading}
              title={candidate.label}
              subtitle={candidate.aiComment}
              prefix={String(index + 1)}
              onClick={() => onSelect(candidate)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function BroadAdvisorSection({
  analysis,
  selection,
  isLoading,
  onSelectionChange,
  onCompare,
}: {
  analysis: BroadSearchAnalysis;
  selection: BroadSearchSelection;
  isLoading: boolean;
  onSelectionChange: (selection: BroadSearchSelection) => void;
  onCompare: () => void;
}) {
  const selectedChips = [selection.type, selection.brand, selection.purpose, selection.priceRange].filter(Boolean);

  return (
    <section className="rounded-lg border border-sky-100 bg-sky-50 p-4 shadow-sm sm:p-6">
      <p className="text-sm font-bold text-sky-700">AIが整理しました</p>
      <h2 className="mt-1 text-2xl font-black text-slate-950">{analysis.normalizedCategory}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-700">{analysis.aiComment}</p>

      {selectedChips.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {selectedChips.map((chip) => (
            <span key={chip} className="rounded-full bg-white px-3 py-1 text-xs font-black text-emerald-700">
              {chip}
            </span>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-4">
        <OptionGroup
          label="種類"
          options={analysis.types}
          selected={selection.type}
          onSelect={(type) => onSelectionChange({ ...selection, type })}
        />
        <OptionGroup
          label="メーカー"
          options={analysis.brands}
          selected={selection.brand}
          onSelect={(brand) => onSelectionChange({ ...selection, brand })}
        />
        <OptionGroup
          label="用途"
          options={analysis.purposes}
          selected={selection.purpose}
          onSelect={(purpose) => onSelectionChange({ ...selection, purpose })}
        />
        <OptionGroup
          label="価格帯"
          options={analysis.priceRanges}
          selected={selection.priceRange}
          onSelect={(priceRange) => onSelectionChange({ ...selection, priceRange })}
        />
      </div>

      <button
        type="button"
        className="mt-5 min-h-14 w-full rounded-lg bg-emerald-600 px-5 text-lg font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
        disabled={isLoading}
        onClick={onCompare}
      >
        この条件で比較する
      </button>
    </section>
  );
}

function OptionGroup({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div>
      <h3 className="text-base font-bold text-slate-950">{label}</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={`min-h-11 rounded-lg border px-3 text-sm font-bold transition ${
              selected === option
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
            }`}
            onClick={() => onSelect(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function ChoiceButton({
  active,
  disabled,
  title,
  subtitle,
  prefix,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  title: string;
  subtitle: string;
  prefix: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`rounded-lg border bg-white p-4 text-left transition hover:border-emerald-400 ${
        active ? "border-emerald-500 ring-4 ring-emerald-100" : "border-slate-200"
      }`}
      disabled={disabled}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-black text-sky-700">
          {prefix}
        </span>
        <div>
          <p className="text-base font-black text-slate-950">{title}</p>
          <p className="mt-1 text-sm leading-6 text-slate-600">{subtitle}</p>
        </div>
      </div>
    </button>
  );
}

function ComparisonSection({
  bestOfferId,
  lowestPriceOfferId,
  offers,
  result,
  sortMode,
  onSortModeChange,
}: {
  bestOfferId: string;
  lowestPriceOfferId: string;
  offers: ProductOfferWithEffectivePrice[];
  result: SearchResult;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <PriceSummary result={result} />

      <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-950">価格比較一覧</h2>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            比較条件: {result.selectedCandidate.label} / 実質価格 = 価格 + 送料 - ポイント還元
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          {sortOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`min-h-10 rounded-md border px-3 text-xs font-black transition ${
                sortMode === option.value
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
              }`}
              onClick={() => onSortModeChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3">
        {(["amazon", "rakuten", "yahoo"] as const).map((site) => {
          const siteOffers = offers.filter((offer) => offer.site === site);
          if (siteOffers.length === 0) return null;

          return (
            <div key={site} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
              <div className="flex items-center justify-between px-1 py-2">
                <h3 className="text-sm font-black text-slate-900">{siteOffers[0].siteName}</h3>
                <span className="text-xs font-bold text-slate-500">{siteOffers.length}件表示</span>
              </div>
              <div className="grid gap-2">
                {siteOffers.map((offer) => (
                  <OfferRow
                    key={offer.id}
                    offer={offer}
                    cheapest={offer.id === lowestPriceOfferId}
                    effectiveBest={offer.id === bestOfferId}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PriceSummary({ result }: { result: SearchResult }) {
  const { summary } = result;

  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="grid gap-2 sm:grid-cols-4">
        <SummaryMetric label="最安値" value={summary.lowestPriceText} />
        <SummaryMetric label="実質最安" value={summary.lowestEffectivePriceText} strong />
        <SummaryMetric label="ポイント重視" value={summary.pointsFocusedSite} />
        <SummaryMetric label="買い時" value={`${summary.buyTimingScore}/100`} />
      </div>
      <p className="mt-3 rounded-md bg-white px-3 py-2 text-sm font-bold leading-6 text-slate-800">
        AIの結論: {summary.aiConclusion}
      </p>
    </div>
  );
}

function SummaryMetric({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-md bg-white p-3">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className={`mt-1 text-base font-black ${strong ? "text-emerald-700" : "text-slate-950"}`}>{value}</p>
    </div>
  );
}

function OfferRow({
  offer,
  cheapest,
  effectiveBest,
}: {
  offer: ProductOfferWithEffectivePrice;
  cheapest: boolean;
  effectiveBest: boolean;
}) {
  return (
    <article className={`rounded-lg border bg-white p-3 ${cheapest ? "border-emerald-400 shadow-sm" : "border-slate-200"}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <img
          className="h-32 w-full rounded-md object-cover sm:h-28 sm:w-28"
          src={offer.imageUrl}
          alt={offer.name}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {cheapest && (
              <span className="rounded bg-rose-600 px-2 py-1 text-xs font-black text-white">最安値</span>
            )}
            {effectiveBest && (
              <span className="rounded bg-emerald-600 px-2 py-1 text-xs font-black text-white">実質最安</span>
            )}
            <span className="rounded bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">{offer.siteName}</span>
            <span className="rounded bg-sky-50 px-2 py-1 text-xs font-bold text-sky-700">{offer.shopName}</span>
            <span className={`rounded px-2 py-1 text-xs font-bold ${offer.inStock ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
              {offer.inStock ? "在庫あり" : "在庫なし"}
            </span>
          </div>
          <h3 className="mt-2 text-base font-bold leading-6 text-slate-950">{offer.name}</h3>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            ブランド: {offer.brand} / モデル: {offer.modelName} / 配送目安: {offer.deliveryEstimate}
          </p>
          <p className="mt-1 break-all text-xs font-semibold text-slate-500">
            relevanceScore: {offer.relevanceScore ?? "-"} / {offer.productUrl}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 text-sm lg:grid-cols-4">
            <PriceBlock label="価格" value={offer.price} large />
            <PriceBlock label="送料" value={offer.shippingFee} />
            <PriceBlock label="ポイント還元" value={offer.points} accent />
            <PriceBlock label="実質価格" value={offer.effectivePrice} strong />
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:w-36">
          <div className="rounded-md bg-slate-50 p-2 text-center">
            <p className="text-xs font-bold text-slate-500">実質</p>
            <p className="text-lg font-black text-emerald-700">{offer.effectivePrice.toLocaleString("ja-JP")}円</p>
          </div>
          <a
            className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-emerald-600 px-3 text-sm font-bold text-white transition hover:bg-emerald-700"
            href={offer.productUrl}
            target="_blank"
            rel="noreferrer"
          >
            ショップで見る
          </a>
        </div>
      </div>
    </article>
  );
}

function PriceBlock({
  label,
  value,
  accent = false,
  strong = false,
  large = false,
}: {
  label: string;
  value: number;
  accent?: boolean;
  strong?: boolean;
  large?: boolean;
}) {
  return (
    <div className={`rounded-md p-2 ${strong ? "bg-emerald-50" : "bg-slate-50"}`}>
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className={`mt-1 font-black ${large || strong ? "text-xl" : "text-base"} ${accent ? "text-sky-700" : strong ? "text-emerald-700" : "text-slate-900"}`}>
        {value.toLocaleString("ja-JP")}円
      </p>
    </div>
  );
}

function AiComment({ result }: { result: SearchResult }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600 shadow-sm">
      <h2 className="text-base font-bold text-slate-950">AIコメント</h2>
      <p className="mt-2">{result.aiSearchComment}</p>
      <ul className="mt-3 flex list-disc flex-col gap-1 pl-5">
        {result.summary.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-semibold text-amber-700">{result.summary.caution}</p>
    </section>
  );
}

function SearchLogPanel({ result }: { result: SearchResult }) {
  const { searchLog } = result;

  return (
    <section className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-600 shadow-sm">
      <h2 className="text-sm font-black text-slate-900">開発用検索ログ</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <LogItem label="元の入力" value={searchLog.originalInput} />
        <LogItem label="正規化後キーワード" value={searchLog.normalizedKeyword} />
        <LogItem label="APIへ送ったキーワード" value={searchLog.apiKeyword} />
        <LogItem label="除外キーワード" value={searchLog.excludedKeywords.join(" / ")} />
        <LogItem label="取得件数" value={`${searchLog.fetchedCount}件`} />
        <LogItem label="表示件数" value={`${searchLog.displayedCount}件`} />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {(["amazon", "rakuten", "yahoo"] as const).map((site) => (
          <div key={site} className="rounded-md bg-white p-2">
            <p className="font-black text-slate-800">{site}</p>
            <p>通信: {searchLog.dataSources[site] === "api" ? "API" : "モック"}</p>
            <p>
              取得 {searchLog.siteCounts[site].fetched}件 / 表示 {searchLog.siteCounts[site].displayed}件
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function LogItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-white p-2">
      <p className="font-bold text-slate-500">{label}</p>
      <p className="font-black text-slate-800">{value || "-"}</p>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
