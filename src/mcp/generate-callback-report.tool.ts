import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { LogReaderService } from '../services/log-reader.service';
import { CallbacksStatsService } from '../services/callbacks-stats.service';
import { z } from 'zod';

@Injectable()
export class GenerateCallbackReportTool {
  constructor(
    private readonly logReaderService: LogReaderService,
    private readonly callbacksStatsService: CallbacksStatsService,
  ) {}

  @Tool({
    name: 'generate_callback_report',
    description: 'Generates a statistical report for Callbacks logs for a given date.',
    parameters: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  async generate(input: { date: string }) {
    try {
      const logStream = await this.logReaderService.getLogStream('Callbacks', input.date);
      const report = await this.callbacksStatsService.analyzeLogStream(logStream);
      return report;
    } catch (error) {
      return { error: error.message };
    }
  }
}