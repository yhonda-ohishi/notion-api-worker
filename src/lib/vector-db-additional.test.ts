import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VectorDBClient } from './vector-db';

global.fetch = vi.fn();

describe('VectorDBClient - Additional Coverage', () => {
  let client: VectorDBClient;
  const apiUrl = 'https://test-vector-db.workers.dev';
  const apiKey = 'test-api-key';

  beforeEach(() => {
    vi.clearAllMocks();
    client = new VectorDBClient(apiUrl, apiKey);
  });

  describe('error handling console.error calls', () => {
    it('should log error when createVector throws non-Error', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      (fetch as any).mockRejectedValue('String error');

      const document = {
        id: 'doc-123',
        content: 'Test content',
        metadata: {
          source: 'notion' as const,
          pageId: 'page-123',
          title: 'Test Title',
          url: 'https://notion.so/page-123',
          lastEditedTime: '2024-01-01T00:00:00.000Z',
        },
      };

      await expect(client.createVector(document)).rejects.toBe('String error');
      expect(consoleSpy).toHaveBeenCalledWith('Error creating vector:', 'String error');
      
      consoleSpy.mockRestore();
    });

    it('should log error when generateEmbedding throws non-Error', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      (fetch as any).mockRejectedValue('Network failure');

      await expect(client.generateEmbedding('Test text')).rejects.toBe('Network failure');
      expect(consoleSpy).toHaveBeenCalledWith('Error generating embedding:', 'Network failure');
      
      consoleSpy.mockRestore();
    });

    it('should log error when batchGenerateEmbeddings throws', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      (fetch as any).mockRejectedValue(new Error('Batch failed'));

      await expect(client.batchGenerateEmbeddings(['text1', 'text2'])).rejects.toThrow('Batch failed');
      expect(consoleSpy).toHaveBeenCalledWith('Error generating batch embeddings:', expect.any(Error));
      
      consoleSpy.mockRestore();
    });

    it('should log error when searchVectors throws', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      (fetch as any).mockRejectedValue(new Error('Search failed'));

      await expect(client.searchVectors('query')).rejects.toThrow('Search failed');
      expect(consoleSpy).toHaveBeenCalledWith('Error searching vectors:', expect.any(Error));
      
      consoleSpy.mockRestore();
    });

    it('should log error when semanticSearch throws', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      (fetch as any).mockRejectedValue(new Error('Semantic search failed'));

      await expect(client.semanticSearch('query')).rejects.toThrow('Semantic search failed');
      expect(consoleSpy).toHaveBeenCalledWith('Error performing semantic search:', expect.any(Error));
      
      consoleSpy.mockRestore();
    });

    it('should log error when syncNotionPage throws', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      (fetch as any).mockRejectedValue(new Error('Sync failed'));

      const page = {
        id: 'page-123',
        title: 'Test Page',
        content: 'Test content',
        url: 'https://notion.so/page-123',
        lastEditedTime: '2024-01-01T00:00:00.000Z',
      };

      await expect(client.syncNotionPage(page)).rejects.toThrow('Sync failed');
      expect(consoleSpy).toHaveBeenCalledWith('Error syncing Notion page:', expect.any(Error));
      
      consoleSpy.mockRestore();
    });
  });

  describe('error response handling', () => {
    it('should throw error when batchGenerateEmbeddings gets non-ok response', async () => {
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Bad Request',
      });

      await expect(client.batchGenerateEmbeddings(['text1'])).rejects.toThrow(
        'Failed to generate batch embeddings: Bad Request'
      );
    });

    it('should throw error when searchVectors gets non-ok response', async () => {
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Internal Server Error',
      });

      await expect(client.searchVectors('query')).rejects.toThrow(
        'Failed to search vectors: Internal Server Error'
      );
    });

    it('should throw error when semanticSearch gets non-ok response', async () => {
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Service Unavailable',
      });

      await expect(client.semanticSearch('query')).rejects.toThrow(
        'Failed to perform semantic search: Service Unavailable'
      );
    });

    it('should throw error when syncNotionPage gets non-ok response', async () => {
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Forbidden',
      });

      const page = {
        id: 'page-123',
        title: 'Test Page',
        content: 'Test content',
        url: 'https://notion.so/page-123',
        lastEditedTime: '2024-01-01T00:00:00.000Z',
      };

      await expect(client.syncNotionPage(page)).rejects.toThrow(
        'Failed to sync Notion page: Forbidden'
      );
    });
  });
});