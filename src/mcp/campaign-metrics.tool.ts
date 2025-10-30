import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { LogReaderService } from '../services/log-reader.service';
import { BaseMcpTool } from './base/base-mcp.tool';

@Injectable()
export class CampaignMetricsTool extends BaseMcpTool {
  constructor(private readonly logReader: LogReaderService) {
    super();
  }

  @Tool({
    name: 'campaign_metrics',
    description: 'Calculate detailed metrics for a specific campaign',
  })
  async getCampaignMetrics(input: { campaignId: string; date: string }) {
    const metrics = {
      totalMessages: 0,
      statusDistribution: {} as Record<string, number>,
      hourlyVolume: {} as Record<string, number>,
      successRate: 0,
      deliveryRate: 0,
    };

    // Process callbacks logs
    const callbacksStream = await this.logReader.getLogStream('Callbacks', input.date);
    for await (const line of callbacksStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data?.campaignId === input.campaignId) {
        metrics.totalMessages++;
        metrics.statusDistribution[data.status] = (metrics.statusDistribution[data.status] || 0) + 1;
        
        const hour = new Date(data.timestamp).getHours().toString().padStart(2, '0');
        metrics.hourlyVolume[hour] = (metrics.hourlyVolume[hour] || 0) + 1;
      }
    }

    // Calculate rates
    if (metrics.totalMessages > 0) {
      const delivered = metrics.statusDistribution['delivered'] || 0;
      const read = metrics.statusDistribution['read'] || 0;
      metrics.successRate = ((delivered + read) / metrics.totalMessages) * 100;
      metrics.deliveryRate = (delivered / metrics.totalMessages) * 100;
    }

    const result = {
      campaignId: input.campaignId,
      date: input.date,
      metrics: {
        ...metrics,
        statusDistribution: Object.entries(metrics.statusDistribution)
          .map(([status, count]) => ({
            status,
            count,
            percentage: (count / metrics.totalMessages) * 100
          })),
        hourlyVolume: Object.entries(metrics.hourlyVolume)
          .map(([hour, count]) => ({
            hour,
            count,
            percentage: (count / metrics.totalMessages) * 100
          }))
          .sort((a, b) => a.hour.localeCompare(b.hour))
      }
    };

    return this.createSuccessResponse(result);
  }
}
