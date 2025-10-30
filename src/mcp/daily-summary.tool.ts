import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { LogReaderService } from '../services/log-reader.service';

@Injectable()
export class DailySummaryTool {
  constructor(private readonly logReader: LogReaderService) {}

  @Tool({
    name: 'daily_summary',
    description: 'Generate comprehensive daily statistics and metrics',
    parameters: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  async getDailySummary(input: { date: string }) {
    const summary = {
      messageVolume: {
        total: 0,
        incoming: 0,
        callbacks: 0
      },
      statusDistribution: {} as Record<string, number>,
      campaigns: {
        total: new Set<string>(),
        success: {} as Record<string, number>,
        failure: {} as Record<string, number>
      },
      templates: {
        usage: {} as Record<string, number>,
        success: {} as Record<string, number>
      },
      wabas: {
        active: new Set<string>(),
        messageCount: {} as Record<string, number>
      }
    };

    // Process incoming messages
    const incomingStream = await this.logReader.getLogStream('Incoming', input.date);
    for await (const line of incomingStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data) {
        summary.messageVolume.incoming++;
        summary.messageVolume.total++;

        if (data.campaignId) {
          summary.campaigns.total.add(data.campaignId);
        }
        if (data.template) {
          summary.templates.usage[data.template] = (summary.templates.usage[data.template] || 0) + 1;
        }
        if (data.wabaNumber) {
          summary.wabas.active.add(data.wabaNumber);
          summary.wabas.messageCount[data.wabaNumber] = (summary.wabas.messageCount[data.wabaNumber] || 0) + 1;
        }
      }
    }

    // Process callbacks
    const callbacksStream = await this.logReader.getLogStream('Callbacks', input.date);
    for await (const line of callbacksStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data) {
        summary.messageVolume.callbacks++;

        if (data.status) {
          summary.statusDistribution[data.status] = (summary.statusDistribution[data.status] || 0) + 1;
          
          if (data.campaignId) {
            if (['delivered', 'read'].includes(data.status)) {
              summary.campaigns.success[data.campaignId] = (summary.campaigns.success[data.campaignId] || 0) + 1;
            } else if (['failed', 'rejected'].includes(data.status)) {
              summary.campaigns.failure[data.campaignId] = (summary.campaigns.failure[data.campaignId] || 0) + 1;
            }
          }

          if (data.template && ['delivered', 'read'].includes(data.status)) {
            summary.templates.success[data.template] = (summary.templates.success[data.template] || 0) + 1;
          }
        }
      }
    }

    return {
      date: input.date,
      messageVolume: summary.messageVolume,
      successRate: {
        overall: summary.messageVolume.callbacks ? 
          ((summary.statusDistribution['delivered'] || 0) + (summary.statusDistribution['read'] || 0)) / 
          summary.messageVolume.callbacks * 100 : 0
      },
      campaigns: {
        total: summary.campaigns.total.size,
        performance: Array.from(summary.campaigns.total).map(id => ({
          id,
          total: (summary.campaigns.success[id] || 0) + (summary.campaigns.failure[id] || 0),
          successRate: (summary.campaigns.success[id] || 0) / 
            ((summary.campaigns.success[id] || 0) + (summary.campaigns.failure[id] || 0)) * 100
        })).sort((a, b) => b.total - a.total)
      },
      templates: Object.entries(summary.templates.usage).map(([name, count]) => ({
        name,
        usage: count,
        successRate: (summary.templates.success[name] || 0) / count * 100
      })).sort((a, b) => b.usage - a.usage),
      wabaPerformance: Array.from(summary.wabas.active).map(id => ({
        id,
        messageCount: summary.wabas.messageCount[id] || 0
      })).sort((a, b) => b.messageCount - a.messageCount),
      statusBreakdown: Object.entries(summary.statusDistribution).map(([status, count]) => ({
        status,
        count,
        percentage: (count / summary.messageVolume.callbacks) * 100
      })).sort((a, b) => b.count - a.count)
    };
  }
}
