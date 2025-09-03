export interface ExtendedEnv extends Env {
  NOTION_API_KEY: string;
  VECTOR_DB_API_KEY?: string;
}

export interface NotionPage {
  id: string;
  title: string;
  content: string;
  url: string;
  lastEditedTime: string;
  properties?: Record<string, any>;
}

export interface VectorDocument {
  id: string;
  content: string;
  metadata: {
    source: 'notion';
    pageId: string;
    title: string;
    url: string;
    lastEditedTime: string;
    [key: string]: any;
  };
}

export interface SyncResult {
  success: boolean;
  pageId: string;
  vectorId?: string;
  error?: string;
}

export interface BatchSyncRequest {
  pageIds?: string[];
  databaseId?: string;
  syncAll?: boolean;
}

export interface SearchRequest {
  query: string;
  limit?: number;
  filter?: {
    pageIds?: string[];
    startDate?: string;
    endDate?: string;
  };
}