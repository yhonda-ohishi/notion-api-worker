import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotionService } from './notion';

global.fetch = vi.fn();

describe('NotionService - Additional Coverage', () => {
  let notionService: NotionService;

  beforeEach(() => {
    vi.clearAllMocks();
    notionService = new NotionService('test-api-key');
  });

  describe('getPageBlocks - error handling', () => {
    it('should handle fetch error in getPageBlocks', async () => {
      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          statusText: 'Block fetch failed',
        });

      const result = await notionService.getPage('page-123');

      expect(result).not.toBeNull();
      expect(result?.content).toBe('');
    });
  });

  describe('blocksToText - additional block types', () => {
    it('should handle toggle block type', async () => {
      const blocks = [
        {
          type: 'toggle',
          toggle: {
            rich_text: [{ plain_text: 'Toggle content' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('Toggle content');
    });

    it('should handle quote block type', async () => {
      const blocks = [
        {
          type: 'quote',
          quote: {
            rich_text: [{ plain_text: 'This is a quote' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('> This is a quote');
    });

    it('should handle callout block type', async () => {
      const blocks = [
        {
          type: 'callout',
          callout: {
            rich_text: [{ plain_text: 'Important callout' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('Important callout');
    });

    it('should skip unknown block types', async () => {
      const blocks = [
        {
          type: 'unknown_type',
          unknown_type: {
            rich_text: [{ plain_text: 'Should be ignored' }],
          },
        },
        {
          type: 'paragraph',
          paragraph: {
            rich_text: [{ plain_text: 'Should be included' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).not.toContain('Should be ignored');
      expect(result?.content).toContain('Should be included');
    });
  });

  describe('extractTitle - edge cases', () => {
    it('should handle properties with title but empty array', async () => {
      const page = {
        id: 'page-123',
        properties: {
          SomeProperty: {
            title: [],
          },
        },
        last_edited_time: '2024-01-01T00:00:00.000Z',
      };

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => page,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.title).toBe('Untitled');
    });

    it('should handle properties with Name but not title type', async () => {
      const page = {
        id: 'page-123',
        properties: {
          Name: {
            type: 'text',
            text: 'Not a title',
          },
        },
        last_edited_time: '2024-01-01T00:00:00.000Z',
      };

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => page,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.title).toBe('Untitled');
    });
  });

  describe('Additional block types coverage', () => {
    it('should handle heading_3 block type', async () => {
      const blocks = [
        {
          type: 'heading_3',
          heading_3: {
            rich_text: [{ plain_text: 'Heading 3' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('### Heading 3');
    });

    it('should handle numbered_list_item block type', async () => {
      const blocks = [
        {
          type: 'numbered_list_item',
          numbered_list_item: {
            rich_text: [{ plain_text: 'First item' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('1. First item');
    });

    it('should handle to_do block type with unchecked', async () => {
      const blocks = [
        {
          type: 'to_do',
          to_do: {
            checked: false,
            rich_text: [{ plain_text: 'Task to do' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('☐ Task to do');
    });

    it('should handle code block without language', async () => {
      const blocks = [
        {
          type: 'code',
          code: {
            rich_text: [{ plain_text: 'const x = 1;' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('```\nconst x = 1;\n```');
    });

    it('should handle heading_2 block type', async () => {
      const blocks = [
        {
          type: 'heading_2',
          heading_2: {
            rich_text: [{ plain_text: 'Heading 2' }],
          },
        },
      ];

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'page-123',
            properties: { title: { title: [{ plain_text: 'Test' }] } },
            last_edited_time: '2024-01-01T00:00:00.000Z',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: blocks,
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.content).toContain('## Heading 2');
    });
  });

  describe('Name property title extraction', () => {
    it('should extract title from Name property when it has title field', async () => {
      const page = {
        id: 'page-123',
        properties: {
          Name: {
            title: [{ plain_text: 'Name Title' }],
          },
        },
        last_edited_time: '2024-01-01T00:00:00.000Z',
      };

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => page,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.title).toBe('Name Title');
    });

    it('should extract title from name property (lowercase) when it has title field', async () => {
      const page = {
        id: 'page-123',
        properties: {
          name: {
            title: [{ plain_text: 'Lowercase Name Title' }],
          },
        },
        last_edited_time: '2024-01-01T00:00:00.000Z',
      };

      (fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => page,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [],
            has_more: false,
          }),
        });

      const result = await notionService.getPage('page-123');
      expect(result?.title).toBe('Lowercase Name Title');
    });
  });

});