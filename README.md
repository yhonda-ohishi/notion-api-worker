# Notion API Worker

Notion APIとvector-dbリポジトリを統合し、Notionコンテンツのセマンティック検索とベクトルストレージを実現するCloudflare Workerです。

## 機能

- Notionページとデータベースコンテンツの取得
- Notionコンテンツの埋め込み生成
- Notionページのベクトルデータベースへの同期
- Notionコンテンツ全体でのセマンティック検索
- バッチ処理機能
- vector-dbリポジトリとの完全統合

## セットアップ

### 前提条件

1. Cloudflareアカウント
2. Notion APIキー
3. デプロイ済みのvector-db worker (https://github.com/ohishi-yhonda-pub/vector-db)

### 環境変数

Cloudflare Workerにシークレットを設定：

```bash
wrangler secret put NOTION_API_KEY
# プロンプトが表示されたらNotion APIキーを入力

wrangler secret put VECTOR_DB_API_KEY
# 必要に応じてVector DB APIキーを入力
```

### 設定

`wrangler.jsonc`を更新：

```json
{
  "vars": { 
    "VECTOR_DB_API_URL": "https://your-vector-db-worker.workers.dev"
  }
}
```

### インストール

```bash
npm install
```

### 開発

```bash
npm run dev
```

### デプロイ

```bash
npm run deploy
```

## APIエンドポイント

### ルートエンドポイント
- `GET /` - API情報と利用可能なエンドポイントを返す

### Notionエンドポイント

#### ページ取得
- `GET /api/notion/pages/:pageId` - 特定のNotionページを取得

#### データベースページ取得
- `GET /api/notion/database/:databaseId` - Notionデータベースからすべてのページを取得

#### ページ検索
- `GET /api/notion/search?q=query` - Notionページを検索

### 同期エンドポイント

#### 単一ページ同期
- `POST /api/sync/page/:pageId` - 特定のページをベクトルデータベースに同期

#### データベース同期
- `POST /api/sync/database/:databaseId` - データベースのすべてのページを同期

#### バッチ同期
- `POST /api/sync/batch` - 複数ページをバッチ同期

リクエストボディ：
```json
{
  "pageIds": ["page-id-1", "page-id-2"],
  "databaseId": "database-id",
  "syncAll": false
}
```

#### 検索と同期
- `POST /api/sync/search` - Notionを検索して結果を同期

リクエストボディ：
```json
{
  "query": "検索キーワード"
}
```

### 検索エンドポイント

#### ベクトル検索
- `POST /api/search` - データベース内のベクトルを検索

リクエストボディ：
```json
{
  "query": "検索キーワード",
  "limit": 10,
  "filter": {
    "pageIds": ["page-id-1"],
    "startDate": "2024-01-01",
    "endDate": "2024-12-31"
  }
}
```

#### セマンティック検索
- `POST /api/search/semantic` - セマンティック検索を実行

リクエストボディ（ベクトル検索と同じ）

## 使用例

### Notionページの取得
```bash
curl https://your-worker.workers.dev/api/notion/pages/PAGE_ID \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### ページをVector DBに同期
```bash
curl -X POST https://your-worker.workers.dev/api/sync/page/PAGE_ID \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### 複数ページのバッチ同期
```bash
curl -X POST https://your-worker.workers.dev/api/sync/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "pageIds": ["page-1", "page-2"],
    "databaseId": "database-id"
  }'
```

### セマンティック検索
```bash
curl -X POST https://your-worker.workers.dev/api/search/semantic \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "query": "機械学習の概念",
    "limit": 5
  }'
```

## アーキテクチャ

このWorkerはNotionとvector-dbリポジトリの間のブリッジとして機能します：

1. **Notion統合**: 公式Notion APIクライアントを使用してページとデータベースを取得
2. **コンテンツ処理**: Notionブロックからテキストコンテンツを抽出・フォーマット
3. **ベクトルストレージ**: 処理されたコンテンツをvector-db workerに送信して埋め込み生成と保存
4. **検索**: 直接ベクトル検索とセマンティック検索の両方を提供

## エラーハンドリング

すべてのエンドポイントには包括的なエラーハンドリングが含まれています：
- 400: Bad Request（無効なパラメータ）
- 404: Not Found（ページ/データベースが見つからない）
- 500: Internal Server Error

## 開発メモ

- ルーティングにHono.jsを使用
- リクエスト検証にZod
- 型安全性のためにTypeScript
- ブラウザベースのリクエストのためのCORSサポート

## ライセンス

MIT