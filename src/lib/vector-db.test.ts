import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VectorDBClient } from './vector-db';
import {
  mockVectorCreateResponse,
  mockEmbeddingResponse,
  mockBatchEmbeddingsResponse,
  mockSearchVectorsResponse,
  mockSemanticSearchResponse,
} from '../test/fixtures/vector-data';

global.fetch = vi.fn();

describe('VectorDBClient', () => {
  let client: VectorDBClient;
  const apiUrl = 'https://test-vector-db.workers.dev';
  const apiKey = 'test-api-key';

  beforeEach(() => {
    vi.clearAllMocks();
    client = new VectorDBClient(apiUrl, apiKey);
  });

  describe('createVector', () => {
    it('should create a vector successfully', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockVectorCreateResponse,
      });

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

      const result = await client.createVector(document);

      expect(result).toEqual({
        id: 'vector-123',
        success: true,
      });

      expect(fetch).toHaveBeenCalledWith(
        `${apiUrl}/api/vectors`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify(document),
        })
      );
    });

    it('should throw error when API returns error', async () => {
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Bad Request',
      });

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

      await expect(client.createVector(document)).rejects.toThrow('Failed to create vector: Bad Request');
    });
  });

  describe('generateEmbedding', () => {
    it('should generate embedding for text', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockEmbeddingResponse,
      });

      const result = await client.generateEmbedding('Test text');

      expect(result).toEqual(mockEmbeddingResponse.embedding);
      expect(fetch).toHaveBeenCalledWith(
        `${apiUrl}/api/embeddings/generate`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ text: 'Test text' }),
        })
      );
    });

    it('should throw error on failed embedding generation', async () => {
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Internal Server Error',
      });

      await expect(client.generateEmbedding('Test text')).rejects.toThrow(
        'Failed to generate embedding: Internal Server Error'
      );
    });
  });

  describe('batchGenerateEmbeddings', () => {
    it('should generate embeddings for multiple texts', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockBatchEmbeddingsResponse,
      });

      const texts = ['Text 1', 'Text 2'];
      const result = await client.batchGenerateEmbeddings(texts);

      expect(result).toEqual(mockBatchEmbeddingsResponse.embeddings);
      expect(fetch).toHaveBeenCalledWith(
        `${apiUrl}/api/embeddings/batch`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ texts }),
        })
      );
    });
  });

  describe('searchVectors', () => {
    it('should search vectors with query', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockSearchVectorsResponse,
      });

      const result = await client.searchVectors('test query', 5);

      expect(result).toEqual(mockSearchVectorsResponse.results);
      expect(fetch).toHaveBeenCalledWith(
        `${apiUrl}/api/search/vectors`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ query: 'test query', limit: 5 }),
        })
      );
    });

    it('should use default limit of 10', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockSearchVectorsResponse,
      });

      await client.searchVectors('test query');

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify({ query: 'test query', limit: 10 }),
        })
      );
    });
  });

  describe('semanticSearch', () => {
    it('should perform semantic search with filter', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockSemanticSearchResponse,
      });

      const filter = { pageIds: ['page-1', 'page-2'] };
      const result = await client.semanticSearch('ML concepts', 5, filter);

      expect(result).toEqual(mockSemanticSearchResponse.results);
      expect(fetch).toHaveBeenCalledWith(
        `${apiUrl}/api/search/semantic`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ query: 'ML concepts', limit: 5, filter }),
        })
      );
    });
  });

  describe('deleteVector', () => {
    it('should delete vector successfully', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
      });

      const result = await client.deleteVector('vector-123');

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        `${apiUrl}/api/vectors/vector-123`,
        expect.objectContaining({
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
          },
        })
      );
    });

    it('should return false on delete failure', async () => {
      (fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Not Found',
      });

      const result = await client.deleteVector('invalid-vector');

      expect(result).toBe(false);
    });

    it('should return false on network error', async () => {
      (fetch as any).mockRejectedValue(new Error('Network error'));

      const result = await client.deleteVector('vector-123');

      expect(result).toBe(false);
    });
  });

  describe('syncNotionPage', () => {
    it('should sync Notion page successfully', async () => {
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({ id: 'sync-123', success: true }),
      });

      const page = {
        id: 'page-123',
        title: 'Test Page',
        content: 'Test content',
        url: 'https://notion.so/page-123',
        lastEditedTime: '2024-01-01T00:00:00.000Z',
      };

      const result = await client.syncNotionPage(page);

      expect(result).toEqual({
        id: 'sync-123',
        success: true,
      });

      expect(fetch).toHaveBeenCalledWith(
        `${apiUrl}/api/notion/pages/page-123/sync`,
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify(page),
        })
      );
    });
  });

  describe('without API key', () => {
    it('should work without API key', async () => {
      const clientWithoutKey = new VectorDBClient(apiUrl);
      
      (fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockVectorCreateResponse,
      });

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

      await clientWithoutKey.createVector(document);

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: {
            'Content-Type': 'application/json',
          },
        })
      );
    });
  });
});