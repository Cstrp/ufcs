import { PrismaClient } from '../generated/prisma/client';

describe('p2002 meta', () => {
  it('shows meta', async () => {
    const prisma = new PrismaClient({
      adapter: new (require('@prisma/adapter-better-sqlite3').PrismaBetterSqlite3)({ url: 'file:./dev.db' }),
    });
    try {
      await prisma.storage.create({ data: { name: 'X1', chatId: -1001234567890n } });
    } catch (error) {
      const err = error as { code: string; meta?: unknown };
      console.log('chat-conflict code:', err.code, 'meta:', JSON.stringify(err.meta));
    }
    try {
      await prisma.storage.create({ data: { name: 'E2E storage', chatId: -7777n } });
    } catch (error) {
      const err = error as { code: string; meta?: unknown };
      console.log('name-conflict code:', err.code, 'meta:', JSON.stringify(err.meta));
    }
    await prisma.$disconnect();
  });
});
