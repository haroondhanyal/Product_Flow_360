import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly client: PrismaClient | null;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    this.client = connectionString
      ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
      : null;
  }

  async ping() {
    if (!this.client) return false;
    await this.client.$queryRaw`SELECT 1`;
    return true;
  }

  async onModuleDestroy() {
    await this.client?.$disconnect();
  }
}
