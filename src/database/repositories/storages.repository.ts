import { Injectable } from '@nestjs/common';

import { StorageChatIdConflictError } from '../../common/exceptions/errors/storage-chat-id-conflict.error';
import { StorageNameConflictError } from '../../common/exceptions/errors/storage-name-conflict.error';
import { StorageNotFoundError } from '../../common/exceptions/errors/storage-not-found.error';
import { isPrismaErrorCode } from '../../common/utils/is-prisma-error-code';
import { uniqueConstraintFields } from '../../common/utils/unique-constraint-fields';
import { toSafeNumber } from '../../common/utils/to-safe-number';
import { PrismaService } from '../prisma.service';

interface StorageRow {
  id: string;
  name: string;
  chatId: bigint;
}

const toStorageResponse = (storage: StorageRow): { id: string; name: string; chat_id: number } => ({
  id: storage.id,
  name: storage.name,
  chat_id: toSafeNumber(storage.chatId),
});

@Injectable()
export class StoragesRepository {
  public constructor(private readonly prisma: PrismaService) {}

  public async create(name: string, chatId: bigint): Promise<{ id: string; name: string; chat_id: number }> {
    let storage: StorageRow;

    try {
      storage = await this.prisma.storage.create({
        data: { name, chatId },
        select: { id: true, name: true, chatId: true },
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        const target = uniqueConstraintFields(error);

        if (target.some((field) => field.includes('chat'))) {
          throw new StorageChatIdConflictError();
        }

        throw new StorageNameConflictError();
      }

      throw error;
    }

    return toStorageResponse(storage);
  }

  public async list() {
    const storages = await this.prisma.storage.findMany({
      select: { id: true, name: true, chatId: true },
      orderBy: { name: 'asc' },
    });

    if (storages.length === 0) {
      return [];
    }

    const storageIds = storages.map((storage) => storage.id);
    const aggregates = await this.prisma.file.groupBy({
      by: ['storageId'],
      where: {
        storageId: { in: storageIds },
        path: { not: { endsWith: '/' } },
      },
      _count: { _all: true },
      _sum: { size: true },
    });
    const aggregateByStorageId = new Map(aggregates.map((aggregate) => [aggregate.storageId, aggregate]));

    return storages.map((storage) => {
      const aggregate = aggregateByStorageId.get(storage.id);

      return {
        id: storage.id,
        name: storage.name,
        chat_id: toSafeNumber(storage.chatId),
        files_amount: aggregate?._count._all ?? 0,
        size: aggregate?._sum.size ? toSafeNumber(aggregate._sum.size) : 0,
      };
    });
  }

  public async getById(storageId: string) {
    const storage = await this.prisma.storage.findUnique({
      where: { id: storageId },
      select: { id: true, name: true, chatId: true },
    });

    if (!storage) {
      throw new StorageNotFoundError();
    }

    return toStorageResponse(storage);
  }

  public async getByFileId(fileId: string) {
    const storage = await this.prisma.storage.findFirst({
      where: {
        files: { some: { id: fileId } },
      },
      select: { id: true, name: true, chatId: true },
    });

    if (!storage) {
      throw new StorageNotFoundError();
    }

    return toStorageResponse(storage);
  }

  public async delete(storageId: string): Promise<void> {
    const result = await this.prisma.storage.deleteMany({
      where: { id: storageId },
    });

    if (result.count === 0) {
      throw new StorageNotFoundError();
    }
  }
}
