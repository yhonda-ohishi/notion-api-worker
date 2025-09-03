# テスト戦略書

## 概要
Notion API Workerのテスト戦略と実装方針を定義します。

## テスト方針

### 1. テストレベル
- **ユニットテスト**: 個別のサービスとクライアントの機能テスト
- **統合テスト**: サービス間の連携テスト
- **APIテスト**: エンドポイントの動作確認

### 2. テストカバレッジ目標
- コードカバレッジ: 80%以上
- 重要なビジネスロジック: 100%
- エラーハンドリング: 100%

### 3. テスト対象

#### ユニットテスト
1. **NotionService** (`src/lib/notion.ts`)
   - `getPage()`: ページ取得のテスト
   - `getDatabasePages()`: データベースページ取得のテスト
   - `searchPages()`: ページ検索のテスト
   - `blocksToText()`: ブロックからテキスト変換のテスト
   - `extractTitle()`: タイトル抽出のテスト

2. **VectorDBClient** (`src/lib/vector-db.ts`)
   - `createVector()`: ベクトル作成のテスト
   - `generateEmbedding()`: 埋め込み生成のテスト
   - `batchGenerateEmbeddings()`: バッチ埋め込み生成のテスト
   - `searchVectors()`: ベクトル検索のテスト
   - `semanticSearch()`: セマンティック検索のテスト
   - `deleteVector()`: ベクトル削除のテスト
   - `syncNotionPage()`: Notionページ同期のテスト

3. **SyncService** (`src/services/sync.ts`)
   - `syncPage()`: 単一ページ同期のテスト
   - `syncDatabase()`: データベース同期のテスト
   - `batchSync()`: バッチ同期のテスト
   - `searchAndSync()`: 検索と同期のテスト

#### APIテスト (`src/index.ts`)
1. **Notionエンドポイント**
   - `GET /api/notion/pages/:pageId`
   - `GET /api/notion/database/:databaseId`
   - `GET /api/notion/search`

2. **同期エンドポイント**
   - `POST /api/sync/page/:pageId`
   - `POST /api/sync/database/:databaseId`
   - `POST /api/sync/batch`
   - `POST /api/sync/search`

3. **検索エンドポイント**
   - `POST /api/search`
   - `POST /api/search/semantic`

### 4. モック戦略
- Notion APIクライアントのモック
- Vector DB APIのモック
- Fetch APIのモック

### 5. テストデータ
- 固定のテストページID
- サンプルNotionブロックデータ
- サンプルベクトルデータ

### 6. エラーケース
- ネットワークエラー
- 認証エラー
- データフォーマットエラー
- タイムアウト
- レート制限

## テストツール
- **フレームワーク**: Vitest
- **モック**: vi.mock, vi.fn
- **アサーション**: Vitest built-in assertions
- **カバレッジ**: Vitest coverage

## ディレクトリ構造
```
src/
├── lib/
│   ├── notion.test.ts
│   └── vector-db.test.ts
├── services/
│   └── sync.test.ts
├── index.test.ts
└── test/
    ├── fixtures/
    │   ├── notion-data.ts
    │   └── vector-data.ts
    └── mocks/
        ├── notion-client.ts
        └── fetch.ts
```

## 実行コマンド
```bash
# すべてのテスト実行
npm test

# カバレッジ付きテスト
npm run test:coverage

# ウォッチモード
npm run test:watch

# 特定のファイルのみ
npm test notion.test.ts
```

## CI/CD統合
- プルリクエスト時に自動実行
- mainブランチマージ前に必須
- カバレッジレポートの自動生成

## 成功基準
1. すべてのテストがパス
2. カバレッジ80%以上
3. エラーハンドリングの完全性
4. パフォーマンステスト合格（レスポンス時間 < 1秒）