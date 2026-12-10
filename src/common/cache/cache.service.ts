import { Inject, Injectable, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly trackedKeys = new Set<string>();
  private readonly maxTrackedKeys: number;

  public constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    configService: ConfigService,
  ) {
    this.maxTrackedKeys = configService.get<number>('cache.maxKeys') ?? 5_000;
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      return await this.cache.get<T>(key);
    } catch (error) {
      this.logger.warn(`Cache read failed for "${key}": ${this.messageOf(error)}`);
      return undefined;
    }
  }

  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    try {
      this.trackKey(key);
      await this.cache.set(key, value, ttlMs);
    } catch (error) {
      this.logger.warn(`Cache write failed for "${key}": ${this.messageOf(error)}`);
    }
  }

  async remember<T>(key: string, factory: () => Promise<T>, ttlMs?: number): Promise<T> {
    const cached = await this.get<T>(key);

    if (cached !== undefined) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, ttlMs);

    return value;
  }

  public async delete(key: string): Promise<void> {
    try {
      await this.cache.del(key);
      this.trackedKeys.delete(key);
    } catch (error) {
      this.logger.warn(`Cache delete failed for "${key}": ${this.messageOf(error)}`);
    }
  }

  public async invalidatePrefix(prefix: string): Promise<void> {
    const keys = [...this.trackedKeys].filter((key) => key.startsWith(prefix));

    if (keys.length === 0) {
      return;
    }

    try {
      await this.cache.mdel(keys);
    } catch (error) {
      this.logger.warn(`Cache prefix invalidation failed for "${prefix}": ${this.messageOf(error)}`);
    } finally {
      for (const key of keys) {
        this.trackedKeys.delete(key);
      }
    }
  }

  private trackKey(key: string): void {
    this.trackedKeys.add(key);

    while (this.trackedKeys.size > this.maxTrackedKeys) {
      const oldestKey = this.trackedKeys.values().next().value as string | undefined;

      if (!oldestKey) {
        return;
      }

      this.trackedKeys.delete(oldestKey);
      void this.cache.del(oldestKey).catch((error: unknown) => {
        this.logger.warn(`Cache eviction failed for "${oldestKey}": ${this.messageOf(error)}`);
      });
    }
  }

  private messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
