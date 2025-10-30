import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { LogReaderService } from '../services/log-reader.service';
import { z } from 'zod';

@Injectable()
export class SearchMsgIdTool {
  constructor(
    private readonly logReaderService: LogReaderService,
  ) {}

  @Tool({
    name: 'search_msg_id',
    description: 'Finds all log lines containing a specific msg_id across both log types for a given date.',
    parameters: z.object({
      msgId: z.string().min(1, 'msg_id cannot be empty'),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  private extractCampaignId(msgId: string): string | null {
    const match = msgId.match(/^([^_]+)_/);
    return match ? match[1] : null;
  }

  async search(input: { msgId: string; date: string }) {
    // Extract campaign ID if the input is a full msg_id
    const campaignId = this.extractCampaignId(input.msgId);
    const searchPattern = campaignId || input.msgId;

    const searchInLogType = async (logType: 'Callbacks' | 'Incoming') => {
      const matches: string[] = [];
      try {
        const logStream = await this.logReaderService.getLogStream(logType, input.date);
        for await (const line of logStream) {
          if (line.includes(searchPattern)) {
            // Extract relevant information before adding to matches
            const msgIdMatch = line.match(/"msg_id":"([^"]+)"/);
            const statusMatch = line.match(/"status":"([^"]+)"/);
            const wabaMatch = line.match(/(\d+):moengage_send/);
            
            if (msgIdMatch) {
              // Only add first 500 characters of the line to prevent memory issues
              matches.push(line.substring(0, 500));
              
              // Stop after 10 matches to prevent memory issues
              if (matches.length >= 10) {
                console.warn(`Found more than 10 matches for ${logType}, truncating results`);
                break;
              }
            }
          }
        }
      } catch (error) {
        console.warn(`Error searching in ${logType} logs for ${input.date}: ${error.message}`);
      }
      return matches;
    };

    const callbacksMatches = await searchInLogType('Callbacks');
    const incomingMatches = await searchInLogType('Incoming');

    return {
      searchedPattern: searchPattern,
      isCampaignId: !!campaignId,
      resultCount: {
        callbacks: callbacksMatches.length,
        incoming: incomingMatches.length
      },
      callbacksMatches,
      incomingMatches,
    };
  }
}
