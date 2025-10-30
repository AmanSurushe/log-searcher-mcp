import { Module } from '@nestjs/common';
import { Tool, McpModule as RekogMcpModule, McpTransportType } from '@rekog/mcp-nest';
import { McpModule } from './mcp/mcp.module';
import { LogReaderService } from './services/log-reader.service';
import { CallbacksStatsService } from './services/callbacks-stats.service';
import { IncomingStatsService } from './services/incoming-stats.service';
import { HealthTool } from './mcp/health.tool';
import { ListDatesTool } from './mcp/list-dates.tool';
import { SearchMsgIdTool } from './mcp/search-msg-id.tool';
import { GenerateCallbackReportTool } from './mcp/generate-callback-report.tool';
import { GenerateIncomingReportTool } from './mcp/generate-incoming-report.tool';

@Module({
  imports: [
    RekogMcpModule.forRoot({
      name: 'log-searcher-mcp',
      version: '1.0.0',
      transport: [McpTransportType.STDIO]
    })
  ],
  providers: [
    LogReaderService,
    CallbacksStatsService,
    IncomingStatsService,
    HealthTool,
    ListDatesTool,
    SearchMsgIdTool,
    GenerateCallbackReportTool,
    GenerateIncomingReportTool
  ]
})
export class AppModule {}