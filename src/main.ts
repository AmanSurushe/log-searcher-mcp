import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { McpExceptionFilter } from './mcp/filters/mcp-exception.filter';

async function bootstrap() {
  console.log('Starting MCP server...');
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn']
  });

  // Add global error handling
  app.useGlobalFilters(new McpExceptionFilter());

  await app.init();
  await app.listen(3000);
}

bootstrap();