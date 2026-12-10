import { NodeAdapter } from '@nestjs/platform-node';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';

import { configureApplication } from './app.setup';
import { setupDocumentation } from './docs';
import { AppModule } from './app.module';

const bootstrap = async (): Promise<void> => {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, new NodeAdapter());
  const configService = app.get(ConfigService);
  const port = configService.getOrThrow<number>('port');

  configureApplication(app, configService);
  setupDocumentation(app, configService);
  app.enableShutdownHooks();

  await app.listen(port, '0.0.0.0');
  logger.log(`ufcs API is listening on http://0.0.0.0:${port}/api/v1`);
  logger.log(`API reference is available at http://0.0.0.0:${port}/api/v1/docs`);
};

bootstrap().catch((error: unknown) => {
  const logger = new Logger('Bootstrap');
  const message = error instanceof Error ? error.message : String(error);

  logger.error(`Application failed to start: ${message}`);
  process.exitCode = 1;
});
