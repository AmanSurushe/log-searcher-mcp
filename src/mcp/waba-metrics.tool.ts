import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { LogReaderService } from '../services/log-reader.service';

@Injectable()
export class WabaMetricsTool {
  constructor(private readonly logReader: LogReaderService) {}

  @Tool({
    name: 'waba_metrics',
    description: 'Calculate performance metrics for a specific WABA number',
    parameters: z.object({
      wabaNumber: z.string().min(1, 'WABA number cannot be empty'),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  async getWabaMetrics(input: { wabaNumber: string; date: string }) {
    const metrics = {
      totalMessages: 0,
      successCount: 0,
      failureCount: 0,
      templateUsage: {} as Record<string, number>,
      campaigns: new Set<string>(),
      hourlyDistribution: {} as Record<string, number>
    };

    // Process incoming logs
    const incomingStream = await this.logReader.getLogStream('Incoming', input.date);
    for await (const line of incomingStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data?.wabaNumber === input.wabaNumber) {
        metrics.totalMessages++;
        
        if (data.template) {
          metrics.templateUsage[data.template] = (metrics.templateUsage[data.template] || 0) + 1;
        }
        
        if (data.campaignId) {
          metrics.campaigns.add(data.campaignId);
        }

        const hour = new Date(data.timestamp).getHours().toString().padStart(2, '0');
        metrics.hourlyDistribution[hour] = (metrics.hourlyDistribution[hour] || 0) + 1;
      }
    }

    // Process callbacks for success/failure counts
    const callbacksStream = await this.logReader.getLogStream('Callbacks', input.date);
    for await (const line of callbacksStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data?.wabaNumber === input.wabaNumber) {
        if (['delivered', 'read'].includes(data.status)) {
          metrics.successCount++;
        } else if (['failed', 'rejected'].includes(data.status)) {
          metrics.failureCount++;
        }
      }
    }

    return {
      wabaNumber: input.wabaNumber,
      date: input.date,
      metrics: {
        totalMessages: metrics.totalMessages,
        successRate: metrics.totalMessages ? 
          (metrics.successCount / metrics.totalMessages) * 100 : 0,
        throughputPerHour: Object.entries(metrics.hourlyDistribution)
          .map(([hour, count]) => ({
            hour,
            count,
            percentage: (count / metrics.totalMessages) * 100
          }))
          .sort((a, b) => a.hour.localeCompare(b.hour)),
        templates: Object.entries(metrics.templateUsage)
          .map(([template, count]) => ({
            template,
            count,
            percentage: (count / metrics.totalMessages) * 100
          }))
          .sort((a, b) => b.count - a.count),
        uniqueCampaigns: Array.from(metrics.campaigns).length,
        campaignList: Array.from(metrics.campaigns)
      }
    };
  }
}
