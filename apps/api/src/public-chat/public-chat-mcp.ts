import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { KNOWLEDGE_LANGUAGES } from '../knowledge/knowledge.types';
import type { PublicKnowledgeSource } from './public-knowledge.service';

export function createPublicChatMcpServer(
  search: (query: string, language: string) => Promise<PublicKnowledgeSource[]>,
) {
  const server = new McpServer({
    name: 'mitra-public-knowledge',
    version: '1.0.0',
  });

  server.registerTool(
    'search_public_company_knowledge',
    {
      title: 'Search public Mitra information',
      description:
        'Semantic-search only public website content, published team/project profiles, public company knowledge documents, and public contact details. Never reads internal BEOS tasks, accounts, or private company documents.',
      inputSchema: {
        query: z.string().min(1).max(4_000),
        language: z.enum(KNOWLEDGE_LANGUAGES),
      },
    },
    async ({ query, language }) => ({
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(await search(query, language)),
        },
      ],
    }),
  );

  return server;
}
