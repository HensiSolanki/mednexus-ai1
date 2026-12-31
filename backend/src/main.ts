import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

function corsOrigins(): Array<string | RegExp> {
  const origins: Array<string | RegExp> = [
    /localhost:\d+/,
    /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
    /\.vercel\.app$/,
  ];
  for (const part of (process.env.FRONTEND_URL ?? '').split(',')) {
    const trimmed = part.trim();
    if (trimmed) origins.push(trimmed);
  }
  return origins;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: corsOrigins(),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
  console.log(`MedNexus API listening on http://0.0.0.0:${port}/api`);
}

bootstrap();
