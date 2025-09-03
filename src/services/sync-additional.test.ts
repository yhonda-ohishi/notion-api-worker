import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyncService } from './sync';
import { NotionService } from '../lib/notion';
import { VectorDBClient } from '../lib/vector-db';

vi.mock('../lib/notion');
vi.mock('../lib/vector-db');

describe('SyncService - Additional Coverage', () => {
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

  describe('batchSync - syncAll error handling', () => {
    it('should handle errors when createVector fails during syncAll', async () => {
      const mockSearchResults = [
        { ...mockPage, id: 'page-1', title: 'Page 1' },
        { ...mockPage, id: 'page-2', title: 'Page 2' },
      ];
      
      mockNotionService.searchPages.mockResolvedValue(mockSearchResults);
      mockVectorDBClient.createVector
        .mockResolvedValueOnce({ id: 'vector-1', success: true })
        .mockRejectedValueOnce(new Error('Vector creation failed'));

      const request = {
        syncAll: true,
      };

      const results = await syncService.batchSync(request);

      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(false);
      expect(results[1].error).toBe('Vector creation failed');
    });
  });

  describe('searchAndSync - error handling', () => {
    it('should handle errors when createVector fails during searchAndSync', async () => {
      const mockSearchResults = [
        { ...mockPage, id: 'search-page-1', title: 'Search Result 1' },
        { ...mockPage, id: 'search-page-2', title: 'Search Result 2' },
      ];

      mockNotionService.searchPages.mockResolvedValue(mockSearchResults);
      mockVectorDBClient.createVector
        .mockResolvedValueOnce({ id: 'vector-1', success: true })
        .mockRejectedValueOnce(new Error('Sync failed'));

      const results = await syncService.searchAndSync('test query');

      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(false);
      expect(results[1].error).toBe('Sync failed');
    });
  });
});