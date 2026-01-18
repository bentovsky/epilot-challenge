import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common';

async function bootstrap(): Promise<void> {
  console.log('Starting application...');
  console.log(`NODE_ENV: ${process.env.NODE_ENV}`);
  console.log(
    `DATABASE_URL: ${process.env.DATABASE_URL ? '[SET]' : '[NOT SET]'}`,
  );
  console.log(`FRONTEND_URL: ${process.env.FRONTEND_URL ?? '[NOT SET]'}`);

  const app = await NestFactory.create(AppModule);

  // Global prefix for all routes
  app.setGlobalPrefix('api');

  // Cookie parser middleware
  app.use(cookieParser());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // CORS configuration
  const isProduction = process.env.NODE_ENV === 'production';
  let frontendUrl = process.env.FRONTEND_URL?.trim();

  // Ensure frontendUrl has a protocol
  if (frontendUrl && !frontendUrl.startsWith('http')) {
    frontendUrl = `https://${frontendUrl}`;
  }

  if (isProduction && !frontendUrl) {
    console.warn(
      'WARNING: FRONTEND_URL not set in production. CORS will use default origin.',
    );
  }

  // Use a callback to validate origin and debug issues
  const allowedOrigin = frontendUrl ?? 'http://localhost:3001';
  console.log(`Allowed CORS origin: "${allowedOrigin}"`);

  app.enableCors({
    origin: (
      requestOrigin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow requests with no origin (like health checks, curl, etc.)
      if (!requestOrigin) {
        callback(null, true);
        return;
      }

      // Check if origin matches
      if (requestOrigin === allowedOrigin) {
        callback(null, true);
        return;
      }

      // Log unexpected origins for debugging
      console.log(
        `CORS: Unexpected origin "${requestOrigin}", expected "${allowedOrigin}"`,
      );
      callback(null, false);
    },
    credentials: true,
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`Application is running on port ${port}`);
  console.log(`Health check available at: /api/health`);
}

void bootstrap();
