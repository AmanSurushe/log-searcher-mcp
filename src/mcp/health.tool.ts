import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';

@Injectable()
export class HealthTool {
    @Tool({
    name: 'health_check',
    description: 'Check the health of the MCP server',
  })
  async check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
