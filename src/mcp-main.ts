import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { McpExceptionFilter } from './mcp/filters/mcp-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });

  app.useGlobalFilters(new McpExceptionFilter());

  await app.init();
}

bootstrap();
