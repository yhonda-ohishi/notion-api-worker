import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyncService } from './sync';
import { NotionService } from '../lib/notion';
import { VectorDBClient } from '../lib/vector-db';

vi.mock('../lib/notion');
vi.mock('../lib/vector-db');

describe('SyncService', () => {
  let syncService: SyncService;
  let mockNotionService: any;
  let mockVectorDBClient: any;
  
  const mockEnv = {
    NOTION_API_KEY: 'test-notion-key',
    VECTOR_DB_API_URL: 'https://test-vector-db.workers.dev',
    VECTOR_DB_API_KEY: 'test-vector-key',
  } as any;

  const mockPage = {
    id: 'page-123',
    title: 'Test Page',
    content: 'Test content',
    url: 'https://notion.so/page-123',
    lastEditedTime: '2024-01-01T00:00:00.000Z',
    properties: {},
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockNotionService = {
      getPage: vi.fn(),
      getDatabasePages: vi.fn(),
      searchPages: vi.fn(),
    };
    
    mockVectorDBClient = {
      createVector: vi.fn(),
    };
    
    (NotionService as any).mockImplementation(() => mockNotionService);
    (VectorDBClient as any).mockImplementation(() => mockVectorDBClient);
    
    syncService = new SyncService(mockEnv);
  });

  describe('syncPage', () => {
    it('should sync a single page successfully', async () => {
      mockNotionService.getPage.mockResolvedValue(mockPage);
      mockVectorDBClient.createVector.mockResolvedValue({
        id: 'vector-123',
        success: true,
      });

      const result = await syncService.syncPage('page-123');

      expect(result).toEqual({
        success: true,
        pageId: 'page-123',
        vectorId: 'vector-123',
      });

      expect(mockNotionService.getPage).toHaveBeenCalledWith('page-123');
      expect(mockVectorDBClient.createVector).toHaveBeenCalledWith({
        id: 'page-123',
        content: 'Test Page\n\nTest content',
        metadata: {
          source: 'notion',
          pageId: 'page-123',
          title: 'Test Page',
          url: 'https://notion.so/page-123',
          lastEditedTime: '2024-01-01T00:00:00.000Z',
        },
      });
    });

    it('should return error when page not found', async () => {
      mockNotionService.getPage.mockResolvedValue(null);

      const result = await syncService.syncPage('invalid-page');

      expect(result).toEqual({
        success: false,
        pageId: 'invalid-page',
        error: 'Page not found',
      });

      expect(mockVectorDBClient.createVector).not.toHaveBeenCalled();
    });

    it('should handle vector creation errors', async () => {
      mockNotionService.getPage.mockResolvedValue(mockPage);
      mockVectorDBClient.createVector.mockRejectedValue(new Error('Vector creation failed'));

      const result = await syncService.syncPage('page-123');

      expect(result).toEqual({
        success: false,
        pageId: 'page-123',
        error: 'Vector creation failed',
      });
    });
  });

  describe('syncDatabase', () => {
    it('should sync all pages from a database', async () => {
      const mockPages = [
        { ...mockPage, id: 'page-1', title: 'Page 1' },
        { ...mockPage, id: 'page-2', title: 'Page 2' },
      ];

      mockNotionService.getDatabasePages.mockResolvedValue(mockPages);
      mockVectorDBClient.createVector
        .mockResolvedValueOnce({ id: 'vector-1', success: true })
        .mockResolvedValueOnce({ id: 'vector-2', success: true });

      const results = await syncService.syncDatabase('db-123');

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        success: true,
        pageId: 'page-1',
        vectorId: 'vector-1',
      });
      expect(results[1]).toEqual({
        success: true,
        pageId: 'page-2',
        vectorId: 'vector-2',
      });

      expect(mockNotionService.getDatabasePages).toHaveBeenCalledWith('db-123');
      expect(mockVectorDBClient.createVector).toHaveBeenCalledTimes(2);
    });

    it('should handle partial failures in database sync', async () => {
      const mockPages = [
        { ...mockPage, id: 'page-1', title: 'Page 1' },
        { ...mockPage, id: 'page-2', title: 'Page 2' },
      ];

      mockNotionService.getDatabasePages.mockResolvedValue(mockPages);
      mockVectorDBClient.createVector
        .mockResolvedValueOnce({ id: 'vector-1', success: true })
        .mockRejectedValueOnce(new Error('Vector creation failed'));

      const results = await syncService.syncDatabase('db-123');

      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(false);
      expect(results[1].error).toBe('Vector creation failed');
    });

    it('should handle database fetch errors', async () => {
      mockNotionService.getDatabasePages.mockRejectedValue(new Error('Database not found'));

      const results = await syncService.syncDatabase('invalid-db');

      expect(results).toHaveLength(1);
      expect(results[0]).toEqual({
        success: false,
        pageId: 'invalid-db',
        error: 'Database not found',
      });
    });
  });

  describe('batchSync', () => {
    it('should sync multiple pages by IDs', async () => {
      mockNotionService.getPage
        .mockResolvedValueOnce({ ...mockPage, id: 'page-1' })
        .mockResolvedValueOnce({ ...mockPage, id: 'page-2' });
      
      mockVectorDBClient.createVector
        .mockResolvedValueOnce({ id: 'vector-1', success: true })
        .mockResolvedValueOnce({ id: 'vector-2', success: true });

      const request = {
        pageIds: ['page-1', 'page-2'],
      };

      const results = await syncService.batchSync(request);

      expect(results).toHaveLength(2);
      expect(results.every(r => r.success)).toBe(true);
      expect(mockNotionService.getPage).toHaveBeenCalledTimes(2);
    });

    it('should sync database when databaseId provided', async () => {
      const mockPages = [{ ...mockPage, id: 'db-page-1' }];
      mockNotionService.getDatabasePages.mockResolvedValue(mockPages);
      mockVectorDBClient.createVector.mockResolvedValue({ id: 'vector-1', success: true });

      const request = {
        databaseId: 'db-123',
      };

      const results = await syncService.batchSync(request);

      expect(results).toHaveLength(1);
      expect(mockNotionService.getDatabasePages).toHaveBeenCalledWith('db-123');
    });

    it('should sync all pages when syncAll is true', async () => {
      const mockSearchResults = [
        { ...mockPage, id: 'all-page-1' },
        { ...mockPage, id: 'all-page-2' },
      ];
      
      mockNotionService.searchPages.mockResolvedValue(mockSearchResults);
      mockVectorDBClient.createVector
        .mockResolvedValueOnce({ id: 'vector-1', success: true })
        .mockResolvedValueOnce({ id: 'vector-2', success: true });

      const request = {
        syncAll: true,
      };

      const results = await syncService.batchSync(request);

      expect(results).toHaveLength(2);
      expect(mockNotionService.searchPages).toHaveBeenCalledWith('');
      expect(mockVectorDBClient.createVector).toHaveBeenCalledTimes(2);
    });

    it('should handle combined batch sync', async () => {
      mockNotionService.getPage.mockResolvedValue({ ...mockPage, id: 'page-1' });
      mockNotionService.getDatabasePages.mockResolvedValue([{ ...mockPage, id: 'db-page-1' }]);
      mockVectorDBClient.createVector.mockResolvedValue({ id: 'vector-1', success: true });

      const request = {
        pageIds: ['page-1'],
        databaseId: 'db-123',
      };

      const results = await syncService.batchSync(request);

      expect(results).toHaveLength(2);
      expect(mockNotionService.getPage).toHaveBeenCalledWith('page-1');
      expect(mockNotionService.getDatabasePages).toHaveBeenCalledWith('db-123');
    });
  });

  describe('searchAndSync', () => {
    it('should search and sync pages', async () => {
      const mockSearchResults = [
        { ...mockPage, id: 'search-page-1', title: 'Search Result 1' },
        { ...mockPage, id: 'search-page-2', title: 'Search Result 2' },
      ];

      mockNotionService.searchPages.mockResolvedValue(mockSearchResults);
      mockVectorDBClient.createVector
        .mockResolvedValueOnce({ id: 'vector-1', success: true })
        .mockResolvedValueOnce({ id: 'vector-2', success: true });

      const results = await syncService.searchAndSync('test query');

      expect(results).toHaveLength(2);
      expect(results.every(r => r.success)).toBe(true);
      expect(mockNotionService.searchPages).toHaveBeenCalledWith('test query');
      
      expect(mockVectorDBClient.createVector).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: expect.objectContaining({
            searchQuery: 'test query',
          }),
        })
      );
    });

    it('should handle search errors', async () => {
      mockNotionService.searchPages.mockRejectedValue(new Error('Search failed'));

      const results = await syncService.searchAndSync('error query');

      expect(results).toHaveLength(1);
      expect(results[0]).toEqual({
        success: false,
        pageId: 'search',
        error: 'Search failed',
      });
    });

    it('should handle empty search results', async () => {
      mockNotionService.searchPages.mockResolvedValue([]);

      const results = await syncService.searchAndSync('no results');

      expect(results).toEqual([]);
      expect(mockVectorDBClient.createVector).not.toHaveBeenCalled();
    });
  });
});