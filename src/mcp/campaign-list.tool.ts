
import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { LogReaderService } from '../services/log-reader.service';

@Injectable()
export class CampaignListTool {
  constructor(private readonly logReader: LogReaderService) {}

  @Tool({
    name: 'campaign_list',
    description: 'List all campaigns with their basic metrics for a date range',
    parameters: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  async getCampaignList(input: { date: string }) {
    const campaigns = new Map<string, { total: number; success: number; failed: number }>();

    // Process incoming logs to get all campaign IDs
    const incomingStream = await this.logReader.getLogStream('Incoming', input.date);
    for await (const line of incomingStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data?.campaignId) {
        if (!campaigns.has(data.campaignId)) {
          campaigns.set(data.campaignId, { total: 0, success: 0, failed: 0 });
        }
      }
    }

    // Process callbacks logs to get stats
    const callbacksStream = await this.logReader.getLogStream('Callbacks', input.date);
    for await (const line of callbacksStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data?.campaignId && campaigns.has(data.campaignId)) {
        const campaign = campaigns.get(data.campaignId);
        if (campaign) {
            campaign.total++;
            if (['delivered', 'read'].includes(data.status)) {
                campaign.success++;
            } else if (['failed', 'rejected'].includes(data.status)) {
                campaign.failed++;
            }
        }
      }
    }

    const campaignList = Array.from(campaigns.entries()).map(([id, metrics]) => ({
      id,
      totalMessages: metrics.total,
      successRate: metrics.total > 0 ? (metrics.success / metrics.total) * 100 : 0,
      failureRate: metrics.total > 0 ? (metrics.failed / metrics.total) * 100 : 0,
    }));

    return { campaigns: campaignList };
  }
}
