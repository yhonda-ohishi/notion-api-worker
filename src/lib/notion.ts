import type { ExtendedEnv, NotionPage } from '../types';

export class NotionService {
  private apiKey: string;
  private baseUrl = 'https://api.notion.com/v1';
  private headers: HeadersInit;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    };
  }

  async getPage(pageId: string): Promise<NotionPage | null> {
    try {
      const response = await fetch(`${this.baseUrl}/pages/${pageId}`, {
        headers: this.headers,
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch page: ${response.statusText}`);
      }

      const page = await response.json();
      
      if (!page.properties) {
        return null;
      }

      const blocks = await this.getPageBlocks(pageId);
      const content = this.blocksToText(blocks);
      const title = this.extractTitle(page.properties);
      
      return {
        id: page.id,
        title,
        content,
        url: page.url || `https://notion.so/${page.id.replace(/-/g, '')}`,
        lastEditedTime: page.last_edited_time,
        properties: page.properties,
      };
    } catch (error) {
      console.error(`Error fetching page ${pageId}:`, error);
      return null;
    }
  }

  async getDatabasePages(databaseId: string): Promise<NotionPage[]> {
    try {
      const response = await fetch(`${this.baseUrl}/databases/${databaseId}/query`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error(`Failed to query database: ${response.statusText}`);
      }

      const data = await response.json();
      const pages: NotionPage[] = [];
      
      for (const page of data.results) {
        if (page.properties) {
          const blocks = await this.getPageBlocks(page.id);
          const content = this.blocksToText(blocks);
          const title = this.extractTitle(page.properties);
          
          pages.push({
            id: page.id,
            title,
            content,
            url: page.url || `https://notion.so/${page.id.replace(/-/g, '')}`,
            lastEditedTime: page.last_edited_time,
            properties: page.properties,
          });
        }
      }

      return pages;
    } catch (error) {
      console.error(`Error fetching database ${databaseId}:`, error);
      return [];
    }
  }

  async searchPages(query: string): Promise<NotionPage[]> {
    try {
      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({
          query,
          filter: {
            property: 'object',
            value: 'page',
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to search: ${response.statusText}`);
      }

      const data = await response.json();
      const pages: NotionPage[] = [];
      
      for (const page of data.results) {
        if (page.object === 'page' && page.properties) {
          const blocks = await this.getPageBlocks(page.id);
          const content = this.blocksToText(blocks);
          const title = this.extractTitle(page.properties);
          
          pages.push({
            id: page.id,
            title,
            content,
            url: page.url || `https://notion.so/${page.id.replace(/-/g, '')}`,
            lastEditedTime: page.last_edited_time,
            properties: page.properties,
          });
        }
      }

      return pages;
    } catch (error) {
      console.error(`Error searching pages with query "${query}":`, error);
      return [];
    }
  }

  private async getPageBlocks(pageId: string): Promise<any[]> {
    const blocks: any[] = [];
    let cursor: string | undefined = undefined;

    try {
      do {
        const url = new URL(`${this.baseUrl}/blocks/${pageId}/children`);
        if (cursor) {
          url.searchParams.append('start_cursor', cursor);
        }

        const response = await fetch(url.toString(), {
          headers: this.headers,
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch blocks: ${response.statusText}`);
        }

        const data = await response.json();
        blocks.push(...data.results);
        cursor = data.has_more ? data.next_cursor : undefined;
      } while (cursor);
    } catch (error) {
      console.error(`Error fetching blocks for page ${pageId}:`, error);
    }

    return blocks;
  }

  private blocksToText(blocks: any[]): string {
    const textParts: string[] = [];

    for (const block of blocks) {
      let text = '';

      switch (block.type) {
        case 'paragraph':
          text = this.richTextToString(block.paragraph?.rich_text || []);
          break;
        case 'heading_1':
          text = `# ${this.richTextToString(block.heading_1?.rich_text || [])}`;
          break;
        case 'heading_2':
          text = `## ${this.richTextToString(block.heading_2?.rich_text || [])}`;
          break;
        case 'heading_3':
          text = `### ${this.richTextToString(block.heading_3?.rich_text || [])}`;
          break;
        case 'bulleted_list_item':
          text = `• ${this.richTextToString(block.bulleted_list_item?.rich_text || [])}`;
          break;
        case 'numbered_list_item':
          text = `1. ${this.richTextToString(block.numbered_list_item?.rich_text || [])}`;
          break;
        case 'to_do':
          const checked = block.to_do?.checked ? '☑' : '☐';
          text = `${checked} ${this.richTextToString(block.to_do?.rich_text || [])}`;
          break;
        case 'toggle':
          text = this.richTextToString(block.toggle?.rich_text || []);
          break;
        case 'quote':
          text = `> ${this.richTextToString(block.quote?.rich_text || [])}`;
          break;
        case 'code':
          const code = this.richTextToString(block.code?.rich_text || []);
          const language = block.code?.language || '';
          text = `\`\`\`${language}\n${code}\n\`\`\``;
          break;
        case 'callout':
          text = this.richTextToString(block.callout?.rich_text || []);
          break;
        default:
          break;
      }

      if (text) {
        textParts.push(text);
      }
    }

    return textParts.join('\n\n');
  }

  private richTextToString(richText: any[]): string {
    return richText.map(text => text.plain_text || '').join('');
  }

  private extractTitle(properties: any): string {
    for (const [key, value] of Object.entries(properties)) {
      if (value && typeof value === 'object' && 'title' in value) {
        const titleValue = value as any;
        if (Array.isArray(titleValue.title) && titleValue.title.length > 0) {
          return this.richTextToString(titleValue.title);
        }
      }
    }

    for (const [key, value] of Object.entries(properties)) {
      if (key.toLowerCase() === 'name' && value && typeof value === 'object') {
        const nameValue = value as any;
        if ('title' in nameValue && Array.isArray(nameValue.title)) {
          return this.richTextToString(nameValue.title);
        }
      }
    }

    return 'Untitled';
  }
}