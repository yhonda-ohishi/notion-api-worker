import { NotionService } from '../lib/notion';
import { VectorDBClient } from '../lib/vector-db';
import type { ExtendedEnv, NotionPage, VectorDocument, SyncResult, BatchSyncRequest } from '../types';

export class SyncService {
  private notion: NotionService;
  private vectorDB: VectorDBClient;

  constructor(env: ExtendedEnv) {
    this.notion = new NotionService(env.NOTION_API_KEY);
    this.vectorDB = new VectorDBClient(env.VECTOR_DB_API_URL, env.VECTOR_DB_API_KEY);
  }

  async syncPage(pageId: string): Promise<SyncResult> {
    try {
      const page = await this.notion.getPage(pageId);
      
      if (!page) {
        return {
          success: false,
          pageId,
          error: 'Page not found',
        };
      }

      const vectorDocument: VectorDocument = {
        id: page.id,
        content: `${page.title}\n\n${page.content}`,
        metadata: {
          source: 'notion',
          pageId: page.id,
          title: page.title,
          url: page.url,
          lastEditedTime: page.lastEditedTime,
        },
      };

      const result = await this.vectorDB.createVector(vectorDocument);

      return {
        success: result.success,
        pageId,
        vectorId: result.id,
      };
    } catch (error) {
      return {
        success: false,
        pageId,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async syncDatabase(databaseId: string): Promise<SyncResult[]> {
    try {
      const pages = await this.notion.getDatabasePages(databaseId);
      const results: SyncResult[] = [];

      for (const page of pages) {
        const vectorDocument: VectorDocument = {
          id: page.id,
          content: `${page.title}\n\n${page.content}`,
          metadata: {
            source: 'notion',
            pageId: page.id,
            title: page.title,
            url: page.url,
            lastEditedTime: page.lastEditedTime,
            databaseId,
          },
        };

        try {
          const result = await this.vectorDB.createVector(vectorDocument);
          results.push({
            success: result.success,
            pageId: page.id,
            vectorId: result.id,
          });
        } catch (error) {
          results.push({
            success: false,
            pageId: page.id,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      return results;
    } catch (error) {
      return [{
        success: false,
        pageId: databaseId,
        error: error instanceof Error ? error.message : 'Unknown error',
      }];
    }
  }

  async batchSync(request: BatchSyncRequest): Promise<SyncResult[]> {
    const results: SyncResult[] = [];

    if (request.pageIds && request.pageIds.length > 0) {
      for (const pageId of request.pageIds) {
        const result = await this.syncPage(pageId);
        results.push(result);
      }
    }

    if (request.databaseId) {
      const dbResults = await this.syncDatabase(request.databaseId);
      results.push(...dbResults);
    }

    if (request.syncAll) {
      const searchResults = await this.notion.searchPages('');
      
      for (const page of searchResults) {
        const vectorDocument: VectorDocument = {
          id: page.id,
          content: `${page.title}\n\n${page.content}`,
          metadata: {
            source: 'notion',
            pageId: page.id,
            title: page.title,
            url: page.url,
            lastEditedTime: page.lastEditedTime,
          },
        };

        try {
          const result = await this.vectorDB.createVector(vectorDocument);
          results.push({
            success: result.success,
            pageId: page.id,
            vectorId: result.id,
          });
        } catch (error) {
          results.push({
            success: false,
            pageId: page.id,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }
    }

    return results;
  }

  async searchAndSync(query: string): Promise<SyncResult[]> {
    try {
      const pages = await this.notion.searchPages(query);
      const results: SyncResult[] = [];

      for (const page of pages) {
        const vectorDocument: VectorDocument = {
          id: page.id,
          content: `${page.title}\n\n${page.content}`,
          metadata: {
            source: 'notion',
            pageId: page.id,
            title: page.title,
            url: page.url,
            lastEditedTime: page.lastEditedTime,
            searchQuery: query,
          },
        };

        try {
          const result = await this.vectorDB.createVector(vectorDocument);
          results.push({
            success: result.success,
            pageId: page.id,
            vectorId: result.id,
          });
        } catch (error) {
          results.push({
            success: false,
            pageId: page.id,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      return results;
    } catch (error) {
      return [{
        success: false,
        pageId: 'search',
        error: error instanceof Error ? error.message : 'Unknown error',
      }];
    }
  }
}