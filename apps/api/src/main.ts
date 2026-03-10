import { NestFactory } from '@nestjs/core';
import { json } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: ['http://localhost:3000'],
  });
  app.use(json({ limit: '12mb' }));
  await app.listen(process.env.PORT ?? 4000);
}
void bootstrap();
