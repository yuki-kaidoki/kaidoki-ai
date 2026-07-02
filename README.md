# カイドキAI

Amazon、楽天市場、Yahooショッピングの商品を比較し、「どこで買うのが一番お得か」「今買うべきか」を判断するAI商品コンシェルジュです。

## 起動方法

Node.js をインストールした環境で、以下を実行してください。

```bash
npm install
npm run dev
```

表示されたURL、通常は `http://localhost:5173` をブラウザで開くと使えます。

本番ビルドを確認する場合:

```bash
npm run build
npm run preview
```

## Ver.3の機能

- 検索モードを切り替え
  - 商品名で探す
  - ざっくり相談する
- 商品名またはキーワードをAI風に理解してから検索
- 入力語の正規化
  - `サンダル` → `メンズ サンダル 人気`
  - `AirPods` → `Apple AirPods Pro 第2世代 USB-C`
  - `iPhone16` → `Apple iPhone 16`
  - `レザーサンダル` → `メンズ レザーサンダル きれいめ`
  - `プロテイン` → `ホエイプロテイン 1kg`
- 「AIが見つけた候補」を表示し、選択した商品だけ比較
- ざっくり相談では、AIがカテゴリを整理
  - 種類
  - メーカー
  - 用途
  - 価格帯
- 選んだ条件をチップ表示
- 選択条件から比較用キーワードを生成
  - 例: `メンズ レザーサンダル きれいめ 10000円以下`
- 型番、商品名、ブランドが近い商品を優先
- ケース、カバー、保護フィルム、充電器などのアクセサリーを除外
- 検索精度改善
  - 除外キーワードで不要商品を除外
  - `relevanceScore` を計算
  - スコアが低い商品を非表示
  - 極端に安すぎる商品を非表示
  - 画像、送料情報、ブランド一致、型番一致を評価
  - 比較結果をサイト別に整理
- 開発用検索ログを画面下部に表示
  - 元の入力
  - 正規化後キーワード
  - 実際にAPIへ送ったキーワード
  - 除外キーワード
  - 取得件数
  - 表示件数
  - サイト別のAPI/モック状態
- AI検索コメントを表示
- Amazon、楽天市場、Yahooショッピングの比較結果を表示
- 商品画像、商品名、サイト名、価格、送料、ポイント還元、実質価格、商品URLを表示
- 価格.com風の比較一覧
  - ショップ名
  - 在庫あり/なし
  - 配送目安
  - 最安値バッジ
  - ショップで見るボタン
- 上部に比較サマリーを表示
  - 最安値
  - 実質最安
  - ポイント重視
  - AIの結論
- 実質価格を自動計算
- 価格が一番安い商品に「最安値」バッジを表示
- 実質価格が一番安い商品に「実質最安」バッジを表示
- AI風の買い時判定
  - おすすめサイト
  - 買い時スコア 0〜100点
  - 結論: 今買ってOK / 比較してから買い / もう少し待ち
  - 理由3つ
  - 注意点1つ
- 並び替え
  - 実質価格順
  - 価格順
  - ポイント順
  - 配送が早い順
- AI診断は比較一覧の下に「AIコメント」として控えめに表示

## 実質価格の計算

```text
実質価格 = 価格 + 送料 - ポイント還元
```

## API連携について

楽天市場APIとYahooショッピングAPIは、`.env` にAPIキーを設定すると実際に検索リクエストを送ります。

APIキー未設定の場合は、ローカル開発しやすいように該当サイトだけモックデータで表示します。Amazonはまだモックデータです。

`.env.example` をコピーして `.env` を作成してください。

```bash
cp .env.example .env
```

Windows PowerShell の例:

```powershell
Copy-Item .env.example .env
```

`.env` に以下を設定します。

```env
VITE_RAKUTEN_APPLICATION_ID=楽天アプリID
VITE_RAKUTEN_ACCESS_KEY=楽天アクセスキー
VITE_YAHOO_CLIENT_ID=Yahooショッピング用Client ID
```

設定後は開発サーバーを再起動してください。

切り替え方法:

- `.env` に `VITE_RAKUTEN_APPLICATION_ID` と `VITE_RAKUTEN_ACCESS_KEY` を設定すると楽天市場APIを使用
- `.env` に `VITE_YAHOO_CLIENT_ID` を設定するとYahooショッピングAPIを使用
- 未設定のサイトはモックデータを使用

API処理は以下に分離しています。

- `src/api/rakuten.ts`
  - `searchRakutenProducts()`
  - `fetch` 先: `https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701`
- `src/api/yahoo.ts`
  - `searchYahooProducts()`
  - `fetch` 先: `https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch`
- `src/api/amazon.ts`
  - 現時点ではモックデータ

楽天市場APIは、2026-07-01版の仕様に合わせて `applicationId` と `accessKey` を使います。YahooショッピングAPIは商品検索（v3）の `appid` にClient IDを指定します。

## AI検索補助について

現時点ではルールベースでAI風の検索補助を実装しています。将来OpenAI APIへ置き換えやすいように、処理を以下に分離しています。

- `src/search/normalize.ts`
  - `normalizeSearch()`
  - ユーザー入力を比較しやすい商品名へ正規化
- `src/search/candidates.ts`
  - `recommendCandidates()`
  - AIが見つけた候補を3件程度提示
- `src/search/matchProducts.ts`
  - `matchProducts()`
  - ブランド、型番、商品名が一致する商品を優先し、アクセサリーを除外
- `src/search/filter.ts`
  - `filterComparableProducts()`
  - 除外キーワード、最低価格、relevanceScoreで表示対象を絞り込み
- `src/search/scoring.ts`
  - `scoreProduct()`
  - 商品名、ブランド、型番、価格、画像、送料情報などからrelevanceScoreを計算
- `src/search/searchProducts.ts`
  - `searchComparableProducts()`
  - 正規化、API検索、スコアリング、フィルタリング、検索ログ生成をまとめる
- `src/search/categoryAdvisor.ts`
  - `analyzeBroadSearch()`
  - `buildBroadSearchKeyword()`
  - 大まかな相談語をカテゴリ、種類、メーカー、用途、価格帯に分解

## ざっくり相談の対応カテゴリ

現時点ではルールベースで以下のカテゴリに対応しています。

- サンダル
- プロテイン
- イヤホン
- バッグ
- スキンケア
- 洗顔
- モバイルバッテリー

## 今後の拡張案

- OpenAI APIによる検索意図理解
- OpenAI APIによるカテゴリ分類と条件候補の生成
- 候補生成のパーソナライズ
- 楽天市場APIのアプリID設定
- YahooショッピングAPIのClient ID設定
- Amazon Product Advertising API連携
- 価格履歴の保存
- セール、クーポン、ポイント倍率の条件反映
- JANコードや型番による商品マッチング精度向上
- 複数候補の商品グルーピング
