export const mockVectorCreateResponse = {
  id: 'vector-123',
  success: true,
};

export const mockEmbeddingResponse = {
  embedding: Array(768).fill(0.1),
};

export const mockBatchEmbeddingsResponse = {
  embeddings: [
    Array(768).fill(0.1),
    Array(768).fill(0.2),
  ],
};

export const mockSearchVectorsResponse = {
  results: [
    {
      id: 'vector-1',
      score: 0.95,
      metadata: {
        source: 'notion',
        pageId: 'page-1',
        title: 'Test Page 1',
        url: 'https://notion.so/page-1',
      },
    },
    {
      id: 'vector-2',
      score: 0.88,
      metadata: {
        source: 'notion',
        pageId: 'page-2',
        title: 'Test Page 2',
        url: 'https://notion.so/page-2',
      },
    },
  ],
};

export const mockSemanticSearchResponse = {
  results: [
    {
      id: 'vector-1',
      score: 0.92,
      content: 'Machine learning is a subset of artificial intelligence...',
      metadata: {
        source: 'notion',
        pageId: 'page-1',
        title: 'ML Concepts',
        url: 'https://notion.so/page-1',
      },
    },
  ],
};