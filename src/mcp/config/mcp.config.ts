import { McpTransportType } from '@rekog/mcp-nest';

export const mcpConfig = {
  name: 'log-searcher-mcp',
  version: '1.0.0',
  protocolVersion: '2024-11-05',
  serverInfo: {
    name: 'log-searcher-mcp',
    version: '1.0.0'
  },
  transport: [McpTransportType.STDIO],
  capabilities: {
    logging: {
      level: 'info'
    },
    tools: {
      listChanged: true
    },
    resources: {
      subscribe: true,
      listChanged: true
    },
    prompts: {
      listChanged: true
    }
  }
};
