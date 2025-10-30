import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { LogReaderService } from '../services/log-reader.service';

@Injectable()
export class TrafficMetricsTool {
  constructor(private readonly logReader: LogReaderService) {}

  @Tool({
    name: 'traffic_metrics',
    description: 'Analyze message traffic patterns and volume trends',
    parameters: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  async getTrafficMetrics(input: { date: string }) {
    const metrics = {
      hourlyDistribution: {} as Record<string, { incoming: number; callbacks: number }>,
      statusCounts: {} as Record<string, number>,
      topCampaigns: {} as Record<string, number>,
      topWabas: {} as Record<string, number>,
      totalVolume: {
        incoming: 0,
        callbacks: 0
      }
    };

    // Initialize hourly buckets
    for (let i = 0; i < 24; i++) {
      const hour = i.toString().padStart(2, '0');
      metrics.hourlyDistribution[hour] = { incoming: 0, callbacks: 0 };
    }

    // Process incoming logs
    const incomingStream = await this.logReader.getLogStream('Incoming', input.date);
    for await (const line of incomingStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data) {
        metrics.totalVolume.incoming++;
        
        // Parse timestamp and extract hour
        let hour: string;
        if (!isNaN(Number(data.timestamp))) {
          // Unix timestamp
          hour = new Date(Number(data.timestamp) * 1000).getHours().toString().padStart(2, '0');
        } else {
          // ISO date string
          hour = new Date(data.timestamp).getHours().toString().padStart(2, '0');
        }
        metrics.hourlyDistribution[hour].incoming++;

        if (data.campaignId) {
          metrics.topCampaigns[data.campaignId] = (metrics.topCampaigns[data.campaignId] || 0) + 1;
        }
        if (data.wabaNumber) {
          metrics.topWabas[data.wabaNumber] = (metrics.topWabas[data.wabaNumber] || 0) + 1;
        }
      }
    }

    // Process callbacks
    const callbacksStream = await this.logReader.getLogStream('Callbacks', input.date);
    for await (const line of callbacksStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data) {
        metrics.totalVolume.callbacks++;
        
        // Parse timestamp and extract hour
        let hour: string;
        if (!isNaN(Number(data.timestamp))) {
          // Unix timestamp
          hour = new Date(Number(data.timestamp) * 1000).getHours().toString().padStart(2, '0');
        } else {
          // ISO date string
          hour = new Date(data.timestamp).getHours().toString().padStart(2, '0');
        }
        metrics.hourlyDistribution[hour].callbacks++;

        if (data.status) {
          metrics.statusCounts[data.status] = (metrics.statusCounts[data.status] || 0) + 1;
        }
      }
    }

    // Calculate peak times and trends
    const hourlyVolume = Object.entries(metrics.hourlyDistribution)
      .map(([hour, counts]) => ({
        hour,
        total: counts.incoming + counts.callbacks,
        ...counts
      }))
      .sort((a, b) => b.total - a.total);

    const peakHours = hourlyVolume.slice(0, 3);

    return {
      date: input.date,
      totalVolume: metrics.totalVolume,
      peakTraffic: {
        topHours: peakHours.map(h => ({
          hour: h.hour,
          total: h.total,
          incoming: h.incoming,
          callbacks: h.callbacks
        })),
        highestVolume: peakHours[0]?.total || 0
      },
      hourlyBreakdown: hourlyVolume,
      statusDistribution: Object.entries(metrics.statusCounts)
        .map(([status, count]) => ({
          status,
          count,
          percentage: (count / metrics.totalVolume.callbacks) * 100
        }))
        .sort((a, b) => b.count - a.count),
      topContributors: {
        campaigns: Object.entries(metrics.topCampaigns)
          .map(([id, count]) => ({ id, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
        wabas: Object.entries(metrics.topWabas)
          .map(([id, count]) => ({ id, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
      }
    };
  }
}
