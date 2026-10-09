import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  authUserInclude,
  toAuthenticatedUser,
} from './auth-user';

const DEV_AUTH_EMAIL = 'admin@example.com';
const DEV_SESSION_FAMILY_ID = 'local-development-auth-bypass';

@Injectable()
export class DevAuthService {
  constructor(private readonly prisma: PrismaService) {}

  async getUser() {
    const user = await this.prisma.user.findUnique({
      where: { email: DEV_AUTH_EMAIL },
      include: authUserInclude,
    });

    if (!user?.isActive) {
      throw new ServiceUnavailableException(
        `Local development auth bypass requires an active ${DEV_AUTH_EMAIL} account`,
      );
    }

    return toAuthenticatedUser(user, DEV_SESSION_FAMILY_ID);
  }
}
