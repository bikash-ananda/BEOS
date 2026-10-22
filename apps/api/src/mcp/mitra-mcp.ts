import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  ProjectStatus,
  ProjectType,
  TaskPriority,
  TaskStatus,
} from '@prisma/client';
import { z } from 'zod';
import type { AuthenticatedUser } from '../auth/auth-user';
import { ProjectListQueryDto } from '../projects/project.dto';
import { ProjectsService } from '../projects/projects.service';
import { TaskListQueryDto } from '../work/dto/work.dto';
import { TasksService } from '../work/tasks.service';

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

const taskStatuses = [
  TaskStatus.NOT_STARTED,
  TaskStatus.IN_PROGRESS,
  TaskStatus.BLOCKED,
  TaskStatus.COMPLETED,
  TaskStatus.CANCELLED,
] as const;

const taskPriorities = [
  TaskPriority.LOW,
  TaskPriority.NORMAL,
  TaskPriority.HIGH,
  TaskPriority.URGENT,
] as const;

function asTextContent(value: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
  };
}

export function createBeosMcpServer(
  projects: ProjectsService,
  tasks: TasksService,
  user: AuthenticatedUser,
): McpServer {
  const server = new McpServer({
    name: 'beos-workspace',
    version: '1.0.0',
  });

  if (user.permissions.includes('projects.read'))
    server.registerTool(
      'list_projects',
      {
        title: 'List BEOS projects',
        description:
          'List projects visible to the configured BEOS user. Results follow the user’s project permissions, and financial fields are included only when that user has finance permission.',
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

  if (user.permissions.includes('projects.read'))
    server.registerTool(
      'get_project',
      {
        title: 'Get BEOS project',
        description:
          'Get one project by its ID, if it is visible to the configured BEOS user. Financial fields are included only when that user has finance permission.',
        inputSchema: {
          projectId: z.string().min(1).max(64),
        },
      },
      async ({ projectId }) =>
        asTextContent(await projects.get(user, projectId)),
    );

  if (user.permissions.includes('tasks.read')) {
    server.registerTool(
      'list_tasks',
      {
        title: 'List BEOS tasks',
        description:
          'List tasks visible to the configured BEOS user. Results use the same assignment, meeting, project, and role visibility rules as the BEOS API.',
        inputSchema: {
          search: z.string().max(120).optional(),
          status: z.enum(taskStatuses).optional(),
          priority: z.enum(taskPriorities).optional(),
          assigneeId: z.string().max(64).optional(),
          projectId: z.string().max(64).optional(),
          mine: z.boolean().optional(),
          overdue: z.boolean().optional(),
          from: z.string().datetime().optional(),
          to: z.string().datetime().optional(),
          page: z.number().int().min(1).optional(),
          limit: z.number().int().min(1).max(100).optional(),
        },
      },
      async (input) => {
        const query = Object.assign(new TaskListQueryDto(), input);
        return asTextContent(await tasks.list(user, query));
      },
    );

    server.registerTool(
      'get_task',
      {
        title: 'Get BEOS task',
        description:
          'Get a task by ID only when the configured BEOS user can access it.',
        inputSchema: { taskId: z.string().min(1).max(64) },
      },
      async ({ taskId }) => asTextContent(await tasks.get(user, taskId)),
    );
  }

  return server;
}
