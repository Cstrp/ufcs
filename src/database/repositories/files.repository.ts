import { Injectable } from '@nestjs/common';

import { FileNotFoundError } from '../../common/exceptions/errors/file-not-found.error';
import { isFolderPath } from '../../common/utils/is-folder-path';
import { PrismaService } from '../prisma.service';

interface CreateFileInput {
  path: string;
  size: bigint;
  storageId: string;
}

interface CreateFileChunkInput {
  telegramFileId: string;
  telegramMessageId?: number | null;
  position: number;
}

@Injectable()
export class FilesRepository {
  public constructor(private readonly prisma: PrismaService) {}

  public createFile(data: CreateFileInput) {
    return this.prisma.file.create({
      data: {
        path: data.path,
        size: data.size,
        storageId: data.storageId,
        isUploaded: false,
      },
    });
  }

  public createFolder(data: CreateFileInput) {
    return this.prisma.file.create({
      data: {
        path: data.path,
        size: data.size,
        storageId: data.storageId,
        isUploaded: true,
      },
    });
  }

  public findUploadedRows(storageId: string, prefix: string) {
    return this.prisma.file.findMany({
      where: {
        storageId,
        isUploaded: true,
        ...(prefix ? { path: { startsWith: prefix } } : {}),
      },
      select: { path: true, size: true },
      orderBy: { path: 'asc' },
    });
  }

  public async listDirectory(storageId: string, prefix: string) {
    const directoryPrefix = prefix ? `${prefix}/` : '';
    const rows = await this.findUploadedRows(storageId, directoryPrefix);
    const entries = new Map<string, { is_file: boolean; size: number; path: string; name: string }>();

    for (const row of rows) {
      if (directoryPrefix && !row.path.startsWith(directoryPrefix)) {
        continue;
      }

      const relativePath = row.path.slice(directoryPrefix.length);
      const [name] = relativePath.split('/');

      if (!name) {
        continue;
      }

      const path = `${directoryPrefix}${name}`;
      const isFile = row.path === path;
      const existingEntry = entries.get(name);

      if (isFile) {
        entries.set(name, {
          path,
          name,
          is_file: true,
          size: Number(row.size),
        });
        continue;
      }

      entries.set(name, {
        path,
        name,
        is_file: false,
        size: (existingEntry?.is_file ? 0 : (existingEntry?.size ?? 0)) + Number(row.size),
      });
    }

    return [...entries.values()].sort((left, right) => {
      if (left.is_file !== right.is_file) {
        return left.is_file ? 1 : -1;
      }

      return left.path.localeCompare(right.path);
    });
  }

  public findCandidatePaths(storageId: string, pathWithoutExtension: string) {
    return this.prisma.file.findMany({
      where: {
        storageId,
        path: { startsWith: pathWithoutExtension },
      },
      select: { path: true },
    });
  }

  public findByPath(storageId: string, path: string) {
    return this.prisma.file.findUnique({
      where: {
        path_storageId: { path, storageId },
      },
    });
  }

  public async findExistingFile(storageId: string, path: string) {
    const file = await this.findByPath(storageId, path);

    if (!file) {
      throw new FileNotFoundError();
    }

    return file;
  }

  public async createChunks(fileId: string, chunks: ReadonlyArray<CreateFileChunkInput>): Promise<void> {
    if (chunks.length === 0) {
      return;
    }

    await this.prisma.fileChunk.createMany({
      data: chunks.map((chunk) => ({
        fileId,
        telegramFileId: chunk.telegramFileId,
        telegramMessageId: chunk.telegramMessageId ?? null,
        position: chunk.position,
      })),
    });
  }

  public listChunks(fileId: string) {
    return this.prisma.fileChunk.findMany({
      where: { fileId },
      orderBy: { position: 'asc' },
    });
  }

  public async markAsUploaded(fileId: string): Promise<void> {
    await this.prisma.file.updateMany({
      where: { id: fileId },
      data: { isUploaded: true },
    });
  }

  public async listChunkMessageIds(storageId: string, path: string): Promise<number[]> {
    const pathFilter = isFolderPath(path)
      ? { path: { startsWith: path } }
      : { OR: [{ path }, { path: { startsWith: `${path}/` } }] };

    const files = await this.prisma.file.findMany({
      where: { storageId, ...pathFilter },
      select: { id: true },
    });

    if (files.length === 0) {
      return [];
    }

    const chunks = await this.prisma.fileChunk.findMany({
      where: {
        fileId: { in: files.map((file) => file.id) },
        telegramMessageId: { not: null },
      },
      select: { telegramMessageId: true },
    });

    return chunks.map((chunk) => chunk.telegramMessageId as number);
  }

  public async deleteByPath(storageId: string, path: string): Promise<void> {
    if (isFolderPath(path)) {
      await this.prisma.file.deleteMany({
        where: {
          storageId,
          path: { startsWith: path },
        },
      });
      return;
    }

    const exactFile = await this.prisma.file.findUnique({
      where: { path_storageId: { path, storageId } },
      select: { id: true },
    });

    if (exactFile) {
      await this.prisma.file.deleteMany({ where: { id: exactFile.id } });
      return;
    }

    await this.prisma.file.deleteMany({
      where: {
        storageId,
        path: { startsWith: `${path}/` },
      },
    });
  }

  public async deleteById(fileId: string): Promise<void> {
    await this.prisma.file.deleteMany({ where: { id: fileId } });
  }

  public async ensureFolder(storageId: string, path: string): Promise<void> {
    if (!path) {
      return;
    }

    await this.prisma.file.upsert({
      where: {
        path_storageId: { path, storageId },
      },
      update: {},
      create: {
        path,
        storageId,
        size: 0n,
        isUploaded: true,
      },
    });
  }

  public async search(storageId: string, prefix: string, searchPath: string) {
    const files = await this.prisma.file.findMany({
      where: {
        storageId,
        ...(prefix ? { path: { startsWith: prefix } } : {}),
      },
      select: { path: true },
      orderBy: { path: 'asc' },
    });
    const normalizedSearch = searchPath.toLocaleLowerCase();

    return files
      .filter((file) => file.path.toLocaleLowerCase().includes(normalizedSearch))
      .map((file) => ({
        path: file.path,
        is_file: !isFolderPath(file.path),
      }));
  }
}
