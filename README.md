# Log Analysis MCP Server

This project is an MCP-compliant Log Analysis Server built with NestJS. It provides a set of tools for analyzing WhatsApp Business API message logs with a focus on numerical metrics and statistical analysis.

## Core Principles

1. **Data-First Approach**
   - Focus on numerical statistics, not raw logs
   - Return aggregated counts, percentages, and metrics
   - Raw logs are only processed internally
   - 5-line limit on any log inspection

2. **Safety Measures**
   - Memory-efficient streaming for log processing
   - Line count limits on all operations
   - Character length limits on output
   - Structured numerical output

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd log-searcher-mcp
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Place your log files:**
   - Create a `src/logs` directory.
   - Place your `.gz` log files in this directory.

4. **Run the application:**
   ```bash
   npm run start
   ```

## Available Tools

### Core Tools

1. **`health_check`**
   - Monitor system health and log processing status
   - Reports log freshness and processing issues
   - Provides system recommendations

2. **`list_dates`**
   - Lists available log dates for both types
   - Validates log file availability

### Analysis Tools

1. **`campaign_metrics`**
   ```typescript
   // Get campaign performance metrics
   const metrics = await campaignMetrics.getCampaignMetrics({
     campaignId: '688c7116542b75e995c8acd2',
     date: '2025-08-07'
   });
   ```
   Returns: Success rates, delivery percentages, volume trends

2. **`msg_lookup`**
   ```typescript
   // Find message details (limited to 5 lines)
   const message = await messageLookup.lookupMessage({
     msgId: 'your-message-id',
     date: '2025-08-07'
   });
   ```
   Returns: Message details and limited transaction trace

3. **`waba_metrics`**
   ```typescript
   // Analyze WABA performance
   const wabaStats = await wabaMetrics.getWabaMetrics({
     wabaNumber: 'your-waba-number',
     date: '2025-08-07'
   });
   ```
   Returns: Throughput rates, template usage, campaign distribution

4. **`traffic_metrics`**
   ```typescript
   // Get traffic patterns
   const traffic = await trafficMetrics.getTrafficMetrics({
     date: '2025-08-07'
   });
   ```
   Returns: Hourly distribution, peak times, volume trends

5. **`daily_summary`**
   ```typescript
   // Get comprehensive daily stats
   const summary = await dailySummary.getDailySummary({
     date: '2025-08-07'
   });
   ```
   Returns: Message volumes, success rates, campaign/template performance

## Best Practices

1. **Performance**
   - Use date filters consistently
   - Prefer aggregated metrics over raw data
   - Consider time ranges for heavy operations

2. **Error Handling**
   - Check for available dates first
   - Handle missing log files gracefully
   - Monitor memory usage with large logs

3. **Data Interpretation**
   - Success Rate = (delivered + read) / total * 100
   - Delivery Rate = delivered / total * 100
   - Traffic Distribution = messages per hour %