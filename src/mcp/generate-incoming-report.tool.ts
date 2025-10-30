import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { LogReaderService } from '../services/log-reader.service';
import { IncomingStatsService } from '../services/incoming-stats.service';
import { z } from 'zod';

@Injectable()
export class GenerateIncomingReportTool {
  constructor(
    private readonly logReaderService: LogReaderService,
    private readonly incomingStatsService: IncomingStatsService,
  ) {}

  @Tool({
    name: 'generate_incoming_report',
    description: 'Generates a statistical report for Incoming logs for a given date.',
    parameters: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  async generate(input: { date: string }) {
    try {
      const logStream = await this.logReaderService.getLogStream('Incoming', input.date);
      const report = await this.incomingStatsService.analyzeLogStream(logStream);
      return report;
    } catch (error) {
      return { error: error.message };
    }
  }
}