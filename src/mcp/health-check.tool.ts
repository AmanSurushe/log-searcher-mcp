import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { LogReaderService } from '../services/log-reader.service';
import { z } from 'zod';

@Injectable()
export class HealthCheckTool {
  constructor(private readonly logReader: LogReaderService) {}

  @Tool({
    name: 'health_check',
    description: 'Monitor system health and log processing status',
    parameters: z.object({}),
  })
  async checkHealth() {
    // Get available dates
    const dates = await this.logReader.listAvailableDates();
    
    // Check most recent logs
    const mostRecentCallbacks = [...dates.Callbacks].sort().pop();
    const mostRecentIncoming = [...dates.Incoming].sort().pop();
    
    const now = new Date();
    const health = {
      status: 'healthy',
      logFreshness: {
        callbacks: {
          lastDate: mostRecentCallbacks,
          ageInHours: mostRecentCallbacks ? 
            Math.round((now.getTime() - new Date(mostRecentCallbacks).getTime()) / (1000 * 60 * 60)) : null
        },
        incoming: {
          lastDate: mostRecentIncoming,
          ageInHours: mostRecentIncoming ?
            Math.round((now.getTime() - new Date(mostRecentIncoming).getTime()) / (1000 * 60 * 60)) : null
        }
      },
      logCounts: {
        callbacks: dates.Callbacks.length,
        incoming: dates.Incoming.length
      },
      recommendations: [] as string[]
    };

    // Add warnings if logs are too old
    if (health.logFreshness.callbacks.ageInHours && health.logFreshness.callbacks.ageInHours > 24) {
      health.recommendations.push('Callbacks logs are more than 24 hours old');
      health.status = 'warning';
    }
    if (health.logFreshness.incoming.ageInHours && health.logFreshness.incoming.ageInHours > 24) {
      health.recommendations.push('Incoming logs are more than 24 hours old');
      health.status = 'warning';
    }

    // Check for missing dates
    const expectedDates = new Set<string>();
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      expectedDates.add(date.toISOString().split('T')[0]);
    }

    const missingCallbacks = Array.from(expectedDates).filter(d => !dates.Callbacks.includes(d));
    const missingIncoming = Array.from(expectedDates).filter(d => !dates.Incoming.includes(d));

    if (missingCallbacks.length > 0) {
      health.recommendations.push(`Missing Callbacks logs for dates: ${missingCallbacks.join(', ')}`);
      health.status = 'warning';
    }
    if (missingIncoming.length > 0) {
      health.recommendations.push(`Missing Incoming logs for dates: ${missingIncoming.join(', ')}`);
      health.status = 'warning';
    }

    return health;
  }
}
