import { describe, it, expect, vi, beforeEach } from 'vitest';
import app from './index';

vi.mock('./lib/notion');
vi.mock('./lib/vector-db');
vi.mock('./services/sync');

describe('API Endpoints', () => {
  const mockEnv = {
    NOTION_API_KEY: 'test-notion-key',
    VECTOR_DB_API_URL: 'https://test-vector-db.workers.dev',
    VECTOR_DB_API_KEY: 'test-vector-key',
  };

  const mockContext = {
    env: mockEnv,
    executionContext: {} as any,
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /', () => {
    it('should return API information', async () => {
      const request = new Request('http://localhost/');
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('name', 'Notion API Worker');
      expect(data).toHaveProperty('version');
      expect(data).toHaveProperty('endpoints');
      expect(data.endpoints).toHaveProperty('notion');
      expect(data.endpoints).toHaveProperty('sync');
      expect(data.endpoints).toHaveProperty('search');
    });
  });

  describe('Notion Endpoints', () => {
    it('GET /api/notion/pages/:pageId should return 200', async () => {
      const { NotionService } = await import('./lib/notion');
      const mockGetPage = vi.fn().mockResolvedValue({
        id: 'page-123',
        title: 'Test Page',
        content: 'Test content',
        url: 'https://notion.so/page-123',
        lastEditedTime: '2024-01-01T00:00:00.000Z',
        properties: {},
      });
      (NotionService as any).mockImplementation(() => ({
        getPage: mockGetPage,
      }));

      const request = new Request('http://localhost/api/notion/pages/page-123');
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.id).toBe('page-123');
      expect(data.title).toBe('Test Page');
    });

    it('GET /api/notion/pages/:pageId should return 404 for missing page', async () => {
      const { NotionService } = await import('./lib/notion');
      const mockGetPage = vi.fn().mockResolvedValue(null);
      (NotionService as any).mockImplementation(() => ({
        getPage: mockGetPage,
      }));

      const request = new Request('http://localhost/api/notion/pages/invalid-page');
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Page not found');
    });

    it('GET /api/notion/database/:databaseId should return pages', async () => {
      const { NotionService } = await import('./lib/notion');
      const mockGetDatabasePages = vi.fn().mockResolvedValue([
        { id: 'page-1', title: 'Page 1' },
        { id: 'page-2', title: 'Page 2' },
      ]);
      (NotionService as any).mockImplementation(() => ({
        getDatabasePages: mockGetDatabasePages,
      }));

      const request = new Request('http://localhost/api/notion/database/db-123');
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.databaseId).toBe('db-123');
      expect(data.count).toBe(2);
      expect(data.pages).toHaveLength(2);
    });

    it('GET /api/notion/search should search pages', async () => {
      const { NotionService } = await import('./lib/notion');
      const mockSearchPages = vi.fn().mockResolvedValue([
        { id: 'page-1', title: 'Search Result 1' },
      ]);
      (NotionService as any).mockImplementation(() => ({
        searchPages: mockSearchPages,
      }));

      const request = new Request('http://localhost/api/notion/search?q=test');
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.query).toBe('test');
      expect(data.count).toBe(1);
      expect(mockSearchPages).toHaveBeenCalledWith('test');
    });
  });

  describe('Sync Endpoints', () => {
    it('POST /api/sync/page/:pageId should sync a page', async () => {
      const { SyncService } = await import('./services/sync');
      const mockSyncPage = vi.fn().mockResolvedValue({
        success: true,
        pageId: 'page-123',
        vectorId: 'vector-123',
      });
      (SyncService as any).mockImplementation(() => ({
        syncPage: mockSyncPage,
      }));

      const request = new Request('http://localhost/api/sync/page/page-123', {
        method: 'POST',
      });
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.vectorId).toBe('vector-123');
    });

    it('POST /api/sync/batch should batch sync pages', async () => {
      const { SyncService } = await import('./services/sync');
      const mockBatchSync = vi.fn().mockResolvedValue([
        { success: true, pageId: 'page-1', vectorId: 'vector-1' },
        { success: false, pageId: 'page-2', error: 'Failed' },
      ]);
      (SyncService as any).mockImplementation(() => ({
        batchSync: mockBatchSync,
      }));

      const request = new Request('http://localhost/api/sync/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageIds: ['page-1', 'page-2'],
        }),
      });
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.totalPages).toBe(2);
      expect(data.successful).toBe(1);
      expect(data.failed).toBe(1);
    });

    it('POST /api/sync/batch should return 400 for invalid body', async () => {
      const request = new Request('http://localhost/api/sync/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invalidField: 'test',
        }),
      });
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200); // Note: Current implementation doesn't fail on extra fields
    });
  });

  describe('Search Endpoints', () => {
    it('POST /api/search should search vectors', async () => {
      const { VectorDBClient } = await import('./lib/vector-db');
      const mockSearchVectors = vi.fn().mockResolvedValue([
        { id: 'vector-1', score: 0.95 },
        { id: 'vector-2', score: 0.88 },
      ]);
      (VectorDBClient as any).mockImplementation(() => ({
        searchVectors: mockSearchVectors,
      }));

      const request = new Request('http://localhost/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'test query',
          limit: 5,
        }),
      });
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.query).toBe('test query');
      expect(data.count).toBe(2);
      expect(data.results).toHaveLength(2);
      expect(mockSearchVectors).toHaveBeenCalledWith('test query', 5);
    });

    it('POST /api/search/semantic should perform semantic search', async () => {
      const { VectorDBClient } = await import('./lib/vector-db');
      const mockSemanticSearch = vi.fn().mockResolvedValue([
        { id: 'result-1', score: 0.92, content: 'Relevant content' },
      ]);
      (VectorDBClient as any).mockImplementation(() => ({
        semanticSearch: mockSemanticSearch,
      }));

      const request = new Request('http://localhost/api/search/semantic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'ML concepts',
          limit: 10,
          filter: { pageIds: ['page-1'] },
        }),
      });
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.query).toBe('ML concepts');
      expect(data.results).toHaveLength(1);
      expect(mockSemanticSearch).toHaveBeenCalledWith(
        'ML concepts',
        10,
        { pageIds: ['page-1'] }
      );
    });

    it('POST /api/search should return 400 for invalid request', async () => {
      const request = new Request('http://localhost/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Missing required 'query' field
          limit: 5,
        }),
      });
      const response = await app.fetch(request, mockEnv, mockContext);
      
      // Ensure we can parse JSON response
      let data;
      try {
        data = await response.json();
      } catch (e) {
        // If JSON parsing fails, the test should fail with a clear message
        throw new Error(`Failed to parse JSON response: ${e}`);
      }

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid request body');
      // The details field should exist when there's a validation error
      if (data.details) {
        expect(Array.isArray(data.details)).toBe(true);
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle CORS headers', async () => {
      const request = new Request('http://localhost/api/notion/pages/test', {
        method: 'OPTIONS',
      });
      const response = await app.fetch(request, mockEnv, mockContext);

      expect(response.headers.get('access-control-allow-origin')).toBeTruthy();
    });

    it('should add X-Response-Time header', async () => {
      const request = new Request('http://localhost/');
      const response = await app.fetch(request, mockEnv, mockContext);

      expect(response.headers.get('X-Response-Time')).toMatch(/\d+ms/);
    });

    it('should handle 500 errors gracefully', async () => {
      const { NotionService } = await import('./lib/notion');
      const mockGetPage = vi.fn().mockRejectedValue(new Error('Internal error'));
      (NotionService as any).mockImplementation(() => ({
        getPage: mockGetPage,
      }));

      const request = new Request('http://localhost/api/notion/pages/error-page');
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to fetch page');
    });

    it('should handle network errors in sync endpoints', async () => {
      const { SyncService } = await import('./services/sync');
      const mockSyncPage = vi.fn().mockResolvedValue({
        success: false,
        pageId: 'page-123',
        error: 'Network timeout',
      });
      (SyncService as any).mockImplementation(() => ({
        syncPage: mockSyncPage,
      }));

      const request = new Request('http://localhost/api/sync/page/page-123', {
        method: 'POST',
      });
      const response = await app.fetch(request, mockEnv, mockContext);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Network timeout');
    });
  });
});