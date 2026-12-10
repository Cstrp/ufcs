import { Injectable } from '@nestjs/common';

import { StorageWorkerNameConflictError } from '../../common/exceptions/errors/storage-worker-name-conflict.error';
import { StorageWorkerTokenConflictError } from '../../common/exceptions/errors/storage-worker-token-conflict.error';
import { StorageNotFoundError } from '../../common/exceptions/errors/storage-not-found.error';
import { isPrismaErrorCode } from '../../common/utils/is-prisma-error-code';
import { uniqueConstraintFields } from '../../common/utils/unique-constraint-fields';
import { PrismaService } from '../prisma.service';

interface CreateStorageWorkerInput {
  name: string;
  token: string;
  storageId: string | null;
}

@Injectable()
export class StorageWorkersRepository {
  public constructor(private readonly prisma: PrismaService) {}

  public async create(data: CreateStorageWorkerInput) {
    try {
      return await this.prisma.storageWorker.create({
        data,
        select: {
          id: true,
          name: true,
          token: true,
          storageId: true,
        },
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        const target = uniqueConstraintFields(error);

        if (target.some((field) => field.includes('token'))) {
          throw new StorageWorkerTokenConflictError();
        }

        throw new StorageWorkerNameConflictError();
      }

      if (isPrismaErrorCode(error, 'P2003')) {
        throw new StorageNotFoundError();
      }

      throw error;
    }
  }

  public async listAll() {
    return this.prisma.storageWorker.findMany({
      select: {
        id: true,
        name: true,
        token: true,
        storageId: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  public async storageHasAny(storageId: string): Promise<boolean> {
    const count = await this.prisma.storageWorker.count({
      where: { storageId },
    });

    return count > 0;
  }

  public findByName(name: string) {
    return this.prisma.storageWorker.findFirst({
      where: { name },
      select: { id: true },
    });
  }

  public async acquireToken(storageId: string, rateLimit: number): Promise<string | null> {
    return this.prisma.$transaction(async (transaction) => {
      const oneMinuteAgo = new Date(Date.now() - 60_000);

      await transaction.storageWorkerUsage.deleteMany({
        where: { dt: { lt: oneMinuteAgo } },
      });

      const workers = await transaction.storageWorker.findMany({
        where: { storageId },
        select: {
          id: true,
          token: true,
          createdAt: true,
          _count: { select: { usages: true } },
        },
      });

      const candidate = workers
        .filter((worker) => worker._count.usages < rateLimit)
        .sort((left, right) => {
          const usageDifference = left._count.usages - right._count.usages;

          if (usageDifference !== 0) {
            return usageDifference;
          }

          return left.createdAt.getTime() - right.createdAt.getTime();
        })[0];

      if (!candidate) {
        return null;
      }

      await transaction.storageWorkerUsage.create({
        data: { storageWorkerId: candidate.id },
      });

      return candidate.token;
    });
  }
}
