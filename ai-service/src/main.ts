import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnalysisAppModule } from './analysis-app.module';
import * as fs from 'fs';

async function bootstrap() {
  const app = await NestFactory.create(AnalysisAppModule);
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3001;
  const socketPath = configService.get<string>('AI_SERVICE_SOCKET_PATH');
  
  app.setGlobalPrefix('api');
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));
  
  if (socketPath) {
    try {
      const dir = socketPath.substring(0, socketPath.lastIndexOf('/'));
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        fs.chmodSync(dir, '777');
      }

      if (fs.existsSync(socketPath)) {
        fs.unlinkSync(socketPath);
      }
      
      await app.listen(socketPath);
      fs.chmodSync(socketPath, '666');
      console.log(`AI Service is running on Unix Socket: ${socketPath}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error(`Failed to start on Unix Socket: ${message}. Falling back to TCP.`);
      await app.listen(port);
      console.log(`AI Service is running on: http://localhost:${port}/api`);
    }
  } else {
    await app.listen(port);
    console.log(`AI Service is running on: http://localhost:${port}/api`);
  }
}

bootstrap();
