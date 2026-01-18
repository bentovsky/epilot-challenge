import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common';

async function bootstrap(): Promise<void> {
  console.log('Starting application...');
  console.log(`NODE_ENV: ${process.env.NODE_ENV}`);
  console.log(`DATABASE_URL: ${process.env.DATABASE_URL ? '[SET]' : '[NOT SET]'}`);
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

  const corsOrigin = frontendUrl ?? 'http://localhost:3001';
  console.log(`CORS origin: "${corsOrigin}"`);
  console.log(`CORS origin length: ${corsOrigin.length}`);
  console.log(`CORS origin char codes: ${[...corsOrigin].map(c => c.charCodeAt(0)).join(',')}`);

  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`Application is running on port ${port}`);
  console.log(`Health check available at: /api/health`);
}

void bootstrap();
