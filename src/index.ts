import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { NotionService } from './lib/notion';
import { VectorDBClient } from './lib/vector-db';
import { SyncService } from './services/sync';
import type { ExtendedEnv, BatchSyncRequest, SearchRequest } from './types';

const app = new Hono<{ Bindings: ExtendedEnv }>();

app.use('/*', cors());

app.use('*', async (c, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  c.header('X-Response-Time', `${ms}ms`);
});

app.get('/', (c) => {
  return c.json({
    name: 'Notion API Worker',
    version: '1.0.0',
    endpoints: {
      notion: {
        'GET /api/notion/pages/:pageId': 'Get a specific Notion page',
        'GET /api/notion/database/:databaseId': 'Get all pages from a database',
        'GET /api/notion/search': 'Search Notion pages',
      },
      sync: {
        'POST /api/sync/page/:pageId': 'Sync a specific page to vector DB',
        'POST /api/sync/database/:databaseId': 'Sync all pages from a database',
        'POST /api/sync/batch': 'Batch sync multiple pages',
        'POST /api/sync/search': 'Search and sync pages',
      },
      search: {
        'POST /api/search': 'Search vectors in the vector DB',
        'POST /api/search/semantic': 'Semantic search in the vector DB',
      },
    },
  });
});

app.get('/api/notion/pages/:pageId', async (c) => {
  try {
    const pageId = c.req.param('pageId');
    const notion = new NotionService(c.env.NOTION_API_KEY);
    const page = await notion.getPage(pageId);

    if (!page) {
      return c.json({ error: 'Page not found' }, 404);
    }

    return c.json(page);
  } catch (error) {
    console.error('Error fetching page:', error);
    return c.json({ error: 'Failed to fetch page' }, 500);
  }
});

app.get('/api/notion/database/:databaseId', async (c) => {
  try {
    const databaseId = c.req.param('databaseId');
    const notion = new NotionService(c.env.NOTION_API_KEY);
    const pages = await notion.getDatabasePages(databaseId);

    return c.json({
      databaseId,
      count: pages.length,
      pages,
    });
  } catch (error) {
    console.error('Error fetching database:', error);
    return c.json({ error: 'Failed to fetch database pages' }, 500);
  }
});

app.get('/api/notion/search', async (c) => {
  try {
    const query = c.req.query('q') || '';
    const notion = new NotionService(c.env.NOTION_API_KEY);
    const pages = await notion.searchPages(query);

    return c.json({
      query,
      count: pages.length,
      pages,
    });
  } catch (error) {
    console.error('Error searching pages:', error);
    return c.json({ error: 'Failed to search pages' }, 500);
  }
});

app.post('/api/sync/page/:pageId', async (c) => {
  try {
    const pageId = c.req.param('pageId');
    const syncService = new SyncService(c.env);
    const result = await syncService.syncPage(pageId);

    if (!result.success) {
      return c.json({ error: result.error }, 400);
    }

    return c.json(result);
  } catch (error) {
    console.error('Error syncing page:', error);
    return c.json({ error: 'Failed to sync page' }, 500);
  }
});

app.post('/api/sync/database/:databaseId', async (c) => {
  try {
    const databaseId = c.req.param('databaseId');
    const syncService = new SyncService(c.env);
    const results = await syncService.syncDatabase(databaseId);

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return c.json({
      databaseId,
      totalPages: results.length,
      successful,
      failed,
      results,
    });
  } catch (error) {
    console.error('Error syncing database:', error);
    return c.json({ error: 'Failed to sync database' }, 500);
  }
});

const batchSyncSchema = z.object({
  pageIds: z.array(z.string()).optional(),
  databaseId: z.string().optional(),
  syncAll: z.boolean().optional(),
});

app.post('/api/sync/batch', async (c) => {
  try {
    const body = await c.req.json();
    const request = batchSyncSchema.parse(body) as BatchSyncRequest;
    
    const syncService = new SyncService(c.env);
    const results = await syncService.batchSync(request);

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return c.json({
      totalPages: results.length,
      successful,
      failed,
      results,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: 'Invalid request body', details: error.errors }, 400);
    }
    console.error('Error batch syncing:', error);
    return c.json({ error: 'Failed to batch sync' }, 500);
  }
});

app.post('/api/sync/search', async (c) => {
  try {
    const body = await c.req.json();
    const { query } = z.object({ query: z.string() }).parse(body);
    
    const syncService = new SyncService(c.env);
    const results = await syncService.searchAndSync(query);

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return c.json({
      query,
      totalPages: results.length,
      successful,
      failed,
      results,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: 'Invalid request body', details: error.errors }, 400);
    }
    console.error('Error search and sync:', error);
    return c.json({ error: 'Failed to search and sync' }, 500);
  }
});

const searchSchema = z.object({
  query: z.string(),
  limit: z.number().min(1).max(100).optional().default(10),
  filter: z.object({
    pageIds: z.array(z.string()).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }).optional(),
});

app.post('/api/search', async (c) => {
  try {
    const body = await c.req.json();
    const request = searchSchema.parse(body) as SearchRequest;
    
    const vectorDB = new VectorDBClient(c.env.VECTOR_DB_API_URL, c.env.VECTOR_DB_API_KEY);
    const results = await vectorDB.searchVectors(request.query, request.limit);

    return c.json({
      query: request.query,
      count: results.length,
      results,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: 'Invalid request body', details: error.errors }, 400);
    }
    console.error('Error searching vectors:', error);
    return c.json({ error: 'Failed to search vectors' }, 500);
  }
});

app.post('/api/search/semantic', async (c) => {
  try {
    const body = await c.req.json();
    const request = searchSchema.parse(body) as SearchRequest;
    
    const vectorDB = new VectorDBClient(c.env.VECTOR_DB_API_URL, c.env.VECTOR_DB_API_KEY);
    const results = await vectorDB.semanticSearch(request.query, request.limit, request.filter);

    return c.json({
      query: request.query,
      count: results.length,
      results,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({ error: 'Invalid request body', details: error.errors }, 400);
    }
    console.error('Error performing semantic search:', error);
    return c.json({ error: 'Failed to perform semantic search' }, 500);
  }
});

app.onError((err, c) => {
  console.error(`Error: ${err.message}`);
  return c.json({ error: err.message }, 500);
});

export default app;