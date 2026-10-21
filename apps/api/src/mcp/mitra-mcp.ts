import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ProjectStatus, ProjectType } from '@prisma/client';
import { z } from 'zod';
import type { AuthenticatedUser } from '../auth/auth-user';
import { ProjectListQueryDto } from '../projects/project.dto';
import { ProjectsService } from '../projects/projects.service';

const projectStatuses = [
  ProjectStatus.DRAFT,
  ProjectStatus.PLANNING,
  ProjectStatus.ACTIVE,
  ProjectStatus.ON_HOLD,
  ProjectStatus.COMPLETED,
  ProjectStatus.CANCELLED,
] as const;

const projectTypes = [
  ProjectType.ENGINEERING,
  ProjectType.SOFTWARE,
  ProjectType.CONSTRUCTION,
  ProjectType.AGRICULTURE,
  ProjectType.IOT,
  ProjectType.AI,
  ProjectType.RESEARCH,
  ProjectType.OTHER,
] as const;

function asTextContent(value: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
  };
}

export function createMitraMcpServer(
  projects: ProjectsService,
  user: AuthenticatedUser,
): McpServer {
  const server = new McpServer({
    name: 'mitra-projects',
    version: '0.0.1',
  });

  server.registerTool(
    'list_projects',
    {
      title: 'List Mitra projects',
      description:
        'List projects visible to the configured Mitra user. Results follow the user’s project permissions, and financial fields are included only when that user has finance permission.',
      inputSchema: {
        search: z.string().max(120).optional(),
        status: z.enum(projectStatuses).optional(),
        type: z.enum(projectTypes).optional(),
        page: z.number().int().min(1).optional(),
        limit: z.number().int().min(1).max(100).optional(),
      },
    },
    async (input) => {
      const query = Object.assign(new ProjectListQueryDto(), input);
      return asTextContent(await projects.list(user, query));
    },
  );

  server.registerTool(
    'get_project',
    {
      title: 'Get Mitra project',
      description:
        'Get one project by its ID, if it is visible to the configured Mitra user. Financial fields are included only when that user has finance permission.',
      inputSchema: {
        projectId: z.string().min(1).max(64),
      },
    },
    async ({ projectId }) => asTextContent(await projects.get(user, projectId)),
  );

  return server;
}
