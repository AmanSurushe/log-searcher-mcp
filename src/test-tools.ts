import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { LogReaderService } from './services/log-reader.service';
import { HealthCheckTool } from './mcp/health-check.tool';
import { ListDatesTool } from './mcp/list-dates.tool';
import { CampaignMetricsTool } from './mcp/campaign-metrics.tool';
import { WabaMetricsTool } from './mcp/waba-metrics.tool';
import { TrafficMetricsTool } from './mcp/traffic-metrics.tool';
import { DailySummaryTool } from './mcp/daily-summary.tool';

@Module({
  providers: [
    LogReaderService,
    HealthCheckTool,
    ListDatesTool,
    CampaignMetricsTool,
    WabaMetricsTool,
    TrafficMetricsTool,
    DailySummaryTool
  ]
})
class TestModule {}

async function runTest() {
  const app = await NestFactory.createApplicationContext(TestModule);

  try {
    // Test Health Check
    const health = app.get(HealthCheckTool);
    console.log('\n=== Health Check ===');
    console.log(await health.checkHealth());

    // Test List Dates
    const dates = app.get(ListDatesTool);
    console.log('\n=== Available Dates ===');
    console.log(await dates.listDates());

    // Test Campaign Metrics
    const campaign = app.get(CampaignMetricsTool);
    console.log('\n=== Campaign Metrics ===');
    console.log(await campaign.getCampaignMetrics({
      campaignId: '688c7116542b75e995c8acd2',
      date: '2025-08-02'
    }));

    // Test WABA Metrics
    const waba = app.get(WabaMetricsTool);
    console.log('\n=== WABA Metrics ===');
    console.log(await waba.getWabaMetrics({
      wabaNumber: '15557194666',
      date: '2025-08-02'
    }));

    // Test Traffic Metrics
    const traffic = app.get(TrafficMetricsTool);
    console.log('\n=== Traffic Metrics ===');
    console.log(await traffic.getTrafficMetrics({
      date: '2025-08-02'
    }));

    // Test Daily Summary
    const summary = app.get(DailySummaryTool);
    console.log('\n=== Daily Summary ===');
    console.log(await summary.getDailySummary({
      date: '2025-08-02'
    }));

  } finally {
    await app.close();
  }
}

runTest().catch(console.error);
