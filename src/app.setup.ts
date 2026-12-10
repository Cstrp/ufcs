import { type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nValidationPipe } from '@nestjs/i18n';

export const configureApplication = (app: INestApplication, configService: ConfigService): void => {
  const corsOrigins = configService.get<string[]>('corsOrigins') ?? ['*'];

  app.setGlobalPrefix('api/v1');
  app.useSecurityHeaders({
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        fontSrc: ["'self'", 'https:'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https:'],
        workerSrc: ["'self'", 'blob:'],
      },
    },
  });
  app.useGlobalPipes(
    new I18nValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableCors({
    origin: corsOrigins.includes('*') ? '*' : corsOrigins,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept-Language'],
    credentials: false,
  });
};
