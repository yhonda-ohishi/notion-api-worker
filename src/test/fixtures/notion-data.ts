export const mockNotionPage = {
  id: 'test-page-123',
  object: 'page',
  created_time: '2024-01-01T00:00:00.000Z',
  last_edited_time: '2024-01-02T00:00:00.000Z',
  url: 'https://notion.so/test-page-123',
  properties: {
    title: {
      id: 'title',
      type: 'title',
      title: [
        {
          type: 'text',
          text: { content: 'Test Page Title', link: null },
          plain_text: 'Test Page Title',
          href: null,
        },
      ],
    },
  },
};

export const mockNotionBlocks = [
  {
    id: 'block-1',
    type: 'paragraph',
    paragraph: {
      rich_text: [
        {
          type: 'text',
          text: { content: 'This is a test paragraph.', link: null },
          plain_text: 'This is a test paragraph.',
        },
      ],
    },
  },
  {
    id: 'block-2',
    type: 'heading_1',
    heading_1: {
      rich_text: [
        {
          type: 'text',
          text: { content: 'Test Heading', link: null },
          plain_text: 'Test Heading',
        },
      ],
    },
  },
  {
    id: 'block-3',
    type: 'bulleted_list_item',
    bulleted_list_item: {
      rich_text: [
        {
          type: 'text',
          text: { content: 'List item 1', link: null },
          plain_text: 'List item 1',
        },
      ],
    },
  },
  {
    id: 'block-4',
    type: 'code',
    code: {
      rich_text: [
        {
          type: 'text',
          text: { content: 'console.log("test");', link: null },
          plain_text: 'console.log("test");',
        },
      ],
      language: 'javascript',
    },
  },
];

export const mockDatabasePages = [
  {
    id: 'db-page-1',
    object: 'page',
    created_time: '2024-01-01T00:00:00.000Z',
    last_edited_time: '2024-01-02T00:00:00.000Z',
    url: 'https://notion.so/db-page-1',
    properties: {
      Name: {
        id: 'title',
        type: 'title',
        title: [
          {
            type: 'text',
            text: { content: 'Database Page 1', link: null },
            plain_text: 'Database Page 1',
          },
        ],
      },
    },
  },
  {
    id: 'db-page-2',
    object: 'page',
    created_time: '2024-01-03T00:00:00.000Z',
    last_edited_time: '2024-01-04T00:00:00.000Z',
    url: 'https://notion.so/db-page-2',
    properties: {
      Name: {
        id: 'title',
        type: 'title',
        title: [
          {
            type: 'text',
            text: { content: 'Database Page 2', link: null },
            plain_text: 'Database Page 2',
          },
        ],
      },
    },
  },
];

export const mockSearchResults = {
  results: [
    mockNotionPage,
    ...mockDatabasePages,
  ],
  has_more: false,
  next_cursor: null,
};