import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotionService } from './notion';
import { mockNotionPage, mockNotionBlocks, mockDatabasePages, mockSearchResults } from '../test/fixtures/notion-data';

global.fetch = vi.fn();

describe('NotionService', () => {
  let notionService: NotionService;

  beforeEach(() => {
    vi.clearAllMocks();
    notionService = new NotionService('test-api-key');
  });

  describe('getPage', () => {
    it('should fetch and format a page correctly', async () => {
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockNotionPage,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: mockNotionBlocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('test-page-123');

      expect(result).toEqual({
        id: 'test-page-123',
        title: 'Test Page Title',
        content: expect.stringContaining('This is a test paragraph'),
        url: 'https://notion.so/test-page-123',
        lastEditedTime: '2024-01-02T00:00:00.000Z',
        properties: mockNotionPage.properties,
      });

      expect(fetch).toHaveBeenCalledWith(
        'https://api.notion.com/v1/pages/test-page-123',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-api-key',
          }),
        })
      );
    });

    it('should return null when page is not found', async () => {
      (fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Not Found',
      });

      const result = await notionService.getPage('invalid-page');

      expect(result).toBeNull();
    });

    it('should handle pages without properties', async () => {
      (fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'test-page',
          object: 'page',
        }),
      });

      const result = await notionService.getPage('test-page');

      expect(result).toBeNull();
    });
  });

  describe('getDatabasePages', () => {
    it('should fetch all pages from a database', async () => {
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: mockDatabasePages,
          }),
        })
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getDatabasePages('test-db-id');

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Database Page 1');
      expect(result[1].title).toBe('Database Page 2');
      expect(fetch).toHaveBeenCalledWith(
        'https://api.notion.com/v1/databases/test-db-id/query',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-api-key',
          }),
        })
      );
    });

    it('should return empty array on error', async () => {
      (fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Not Found',
      });

      const result = await notionService.getDatabasePages('invalid-db');

      expect(result).toEqual([]);
    });
  });

  describe('searchPages', () => {
    it('should search for pages with query', async () => {
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockSearchResults,
        })
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.searchPages('test query');

      expect(result).toHaveLength(3);
      expect(fetch).toHaveBeenCalledWith(
        'https://api.notion.com/v1/search',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            query: 'test query',
            filter: {
              property: 'object',
              value: 'page',
            },
          }),
        })
      );
    });

    it('should handle empty search results', async () => {
      (fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [],
          has_more: false,
        }),
      });

      const result = await notionService.searchPages('no results');

      expect(result).toEqual([]);
    });

    it('should return empty array on search error', async () => {
      (fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Bad Request',
      });

      const result = await notionService.searchPages('error query');

      expect(result).toEqual([]);
    });
  });

  describe('blocksToText', () => {
    it('should convert different block types to text', async () => {
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockNotionPage,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: mockNotionBlocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('test-page-123');

      expect(result?.content).toContain('This is a test paragraph');
      expect(result?.content).toContain('# Test Heading');
      expect(result?.content).toContain('• List item 1');
      expect(result?.content).toContain('```javascript\nconsole.log("test");\n```');
    });

    it('should handle pagination for blocks', async () => {
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockNotionPage,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [mockNotionBlocks[0]],
            has_more: true,
            next_cursor: 'cursor-1',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [mockNotionBlocks[1]],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('test-page-123');

      expect(fetch).toHaveBeenCalledTimes(3);
      expect(result?.content).toContain('This is a test paragraph');
      expect(result?.content).toContain('# Test Heading');
    });
  });

  describe('extractTitle', () => {
    it('should extract title from title property', async () => {
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockNotionPage,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('test-page-123');

      expect(result?.title).toBe('Test Page Title');
    });

    it('should use "Untitled" when no title is found', async () => {
      const pageWithoutTitle = {
        ...mockNotionPage,
        properties: {},
      };
      
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => pageWithoutTitle,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('test-page-123');

      expect(result?.title).toBe('Untitled');
    });

    it('should extract title from Name property as fallback', async () => {
      const pageWithNameProperty = {
        ...mockNotionPage,
        properties: {
          Name: {
            type: 'title',
            title: [
              {
                plain_text: 'Name Property Title',
              },
            ],
          },
        },
      };
      
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => pageWithNameProperty,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('test-page-123');

      expect(result?.title).toBe('Name Property Title');
    });
  });
});