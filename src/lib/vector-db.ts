import type { ExtendedEnv, VectorDocument, NotionPage } from '../types';

export class VectorDBClient {
  private apiUrl: string;
  private apiKey?: string;

  constructor(apiUrl: string, apiKey?: string) {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
  }

  async createVector(document: VectorDocument): Promise<{ id: string; success: boolean }> {
    try {
      const response = await fetch(`${this.apiUrl}/api/vectors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify(document),
      });

      if (!response.ok) {
        throw new Error(`Failed to create vector: ${response.statusText}`);
      }

      const result = await response.json();
      return { id: result.id, success: true };
    } catch (error) {
      console.error('Error creating vector:', error);
      throw error;
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await fetch(`${this.apiUrl}/api/embeddings/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error(`Failed to generate embedding: ${response.statusText}`);
      }

      const result = await response.json();
      return result.embedding;
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw error;
    }
  }

  async batchGenerateEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      const response = await fetch(`${this.apiUrl}/api/embeddings/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({ texts }),
      });

      if (!response.ok) {
        throw new Error(`Failed to generate batch embeddings: ${response.statusText}`);
      }

      const result = await response.json();
      return result.embeddings;
    } catch (error) {
      console.error('Error generating batch embeddings:', error);
      throw error;
    }
  }

  async searchVectors(query: string, limit: number = 10): Promise<any[]> {
    try {
      const response = await fetch(`${this.apiUrl}/api/search/vectors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({ query, limit }),
      });

      if (!response.ok) {
        throw new Error(`Failed to search vectors: ${response.statusText}`);
      }

      const result = await response.json();
      return result.results;
    } catch (error) {
      console.error('Error searching vectors:', error);
      throw error;
    }
  }

  async semanticSearch(query: string, limit: number = 10, filter?: any): Promise<any[]> {
    try {
      const response = await fetch(`${this.apiUrl}/api/search/semantic`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({ query, limit, filter }),
      });

      if (!response.ok) {
        throw new Error(`Failed to perform semantic search: ${response.statusText}`);
      }

      const result = await response.json();
      return result.results;
    } catch (error) {
      console.error('Error performing semantic search:', error);
      throw error;
    }
  }

  async deleteVector(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.apiUrl}/api/vectors/${id}`, {
        method: 'DELETE',
        headers: {
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete vector: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error deleting vector:', error);
      return false;
    }
  }

  async syncNotionPage(page: NotionPage): Promise<{ id: string; success: boolean }> {
    try {
      const response = await fetch(`${this.apiUrl}/api/notion/pages/${page.id}/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify(page),
      });

      if (!response.ok) {
        throw new Error(`Failed to sync Notion page: ${response.statusText}`);
      }

      const result = await response.json();
      return { id: result.id, success: true };
    } catch (error) {
      console.error('Error syncing Notion page:', error);
      throw error;
    }
  }
}