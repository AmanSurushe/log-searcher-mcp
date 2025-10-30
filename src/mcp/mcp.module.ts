import { Module } from '@nestjs/common';
import { McpModule as RekogMcpModule } from '@rekog/mcp-nest';
import { LogReaderService } from '../services/log-reader.service';
import { CallbacksStatsService } from '../services/callbacks-stats.service';
import { IncomingStatsService } from '../services/incoming-stats.service';

// Import all tools
import { CampaignMetricsTool } from './campaign-metrics.tool';
import { MessageLookupTool } from './msg-lookup.tool';
import { HealthCheckTool } from './health-check.tool';
import { ListDatesTool } from './list-dates.tool';
import { WabaMetricsTool } from './waba-metrics.tool';
import { TrafficMetricsTool } from './traffic-metrics.tool';
import { DailySummaryTool } from './daily-summary.tool';
import { CampaignListTool } from './campaign-list.tool';
import { mcpConfig } from './config/mcp.config';

@Module({
  imports: [RekogMcpModule.forRoot(mcpConfig)],
  providers: [
    // Services
    LogReaderService,
    CallbacksStatsService,
    IncomingStatsService,

    // Core Tools
    HealthCheckTool,
    ListDatesTool,

    // Analysis Tools
    CampaignMetricsTool,
    MessageLookupTool,
    WabaMetricsTool,
    TrafficMetricsTool,
    DailySummaryTool,
    CampaignListTool,
  ],
  exports: [
    // Services
    LogReaderService,
    CallbacksStatsService,
    IncomingStatsService,

    // Core Tools
    HealthCheckTool,
    ListDatesTool,

    // Analysis Tools
    CampaignMetricsTool,
    MessageLookupTool,
    WabaMetricsTool,
    TrafficMetricsTool,
    DailySummaryTool,
    CampaignListTool,
  ],
})
export class McpModule {}