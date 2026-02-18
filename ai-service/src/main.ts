import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnalysisAppModule } from './analysis-app.module';

async function bootstrap() {
  const app = await NestFactory.create(AnalysisAppModule);
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3001;
  
  app.setGlobalPrefix('api');
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));
  
  await app.listen(port);
  console.log(`AI Service is running on: http://localhost:${port}/api`);
}

bootstrap();
