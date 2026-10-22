import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { authUserInclude, toAuthenticatedUser } from '../auth/auth-user';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from '../projects/projects.service';
import { TasksService } from '../work/tasks.service';
import { createBeosMcpServer } from './mitra-mcp';

async function bootstrap(): Promise<void> {
  const email = process.env.MCP_USER_EMAIL?.trim();
  if (!email) {
    throw new Error(
      'MCP_USER_EMAIL is required. Set it to an active BEOS account with project or task read permission.',
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  try {
    const prisma = app.get(PrismaService);
    const userRecord = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' }, isActive: true },
      include: authUserInclude,
    });
    if (!userRecord) {
      throw new Error(`No active BEOS account found for ${email}.`);
    }

    const user = toAuthenticatedUser(userRecord, 'mcp-local');
    if (
      !user.permissions.includes(PERMISSION_KEYS.projectsRead) &&
      !user.permissions.includes(PERMISSION_KEYS.tasksRead)
    ) {
      throw new Error(
        `BEOS account ${email} needs ${PERMISSION_KEYS.projectsRead} or ${PERMISSION_KEYS.tasksRead} permission.`,
      );
    }

    const server = createBeosMcpServer(
      app.get(ProjectsService),
      app.get(TasksService),
      user,
    );
    const transport = new StdioServerTransport();

    process.once('SIGINT', () => {
      void server.close().then(() => app.close());
    });
    process.once('SIGTERM', () => {
      void server.close().then(() => app.close());
    });

    await server.connect(transport);
  } catch (error) {
    await app.close();
    throw error;
  }
}

void bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`BEOS MCP server failed to start: ${message}\n`);
  process.exitCode = 1;
});
