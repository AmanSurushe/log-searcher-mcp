import { HealthCheckTool } from './mcp/health-check.tool';
import { ListDatesTool } from './mcp/list-dates.tool';
import { CampaignMetricsTool } from './mcp/campaign-metrics.tool';
import { WabaMetricsTool } from './mcp/waba-metrics.tool';
import { TrafficMetricsTool } from './mcp/traffic-metrics.tool';
import { DailySummaryTool } from './mcp/daily-summary.tool';
import { LogReaderService } from './services/log-reader.service';

async function runTest() {
  const logReader = new LogReaderService();
  
  // Test Health Check
  const health = new HealthCheckTool(logReader);
  console.log('\n=== Health Check ===');
  console.log(await health.checkHealth());

  // Test List Dates
  const dates = new ListDatesTool();
  console.log('\n=== Available Dates ===');
  console.log(await dates.listDates());

  // Test Campaign Metrics
  const campaign = new CampaignMetricsTool(logReader);
  console.log('\n=== Campaign Metrics ===');
  console.log(await campaign.getCampaignMetrics({
    campaignId: '688c7116542b75e995c8acd2',
    date: '2025-08-02'
  }));

  // Test WABA Metrics
  const waba = new WabaMetricsTool(logReader);
  console.log('\n=== WABA Metrics ===');
  console.log(await waba.getWabaMetrics({
    wabaNumber: '1234567890',
    date: '2025-08-02'
  }));

  // Test Traffic Metrics
  const traffic = new TrafficMetricsTool(logReader);
  console.log('\n=== Traffic Metrics ===');
  console.log(await traffic.getTrafficMetrics({
    date: '2025-08-02'
  }));

  // Test Daily Summary
  const summary = new DailySummaryTool(logReader);
  console.log('\n=== Daily Summary ===');
  console.log(await summary.getDailySummary({
    date: '2025-08-02'
  }));
}

runTest().catch(console.error);
