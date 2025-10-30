import { Injectable } from '@nestjs/common';
import * as readline from 'readline';

@Injectable()
export class IncomingStatsService {
  async analyzeLogStream(logStream: readline.Interface): Promise<any> {
    const wabaNumberCounts: { [key: string]: number } = {};
    const campaignIdCounts: { [key: string]: number } = {};
    const templateNameCounts: { [key: string]: number } = {};
    let totalRecords = 0;

    for await (const line of logStream) {
      totalRecords++;

      if (line.includes("Payload received from Moengage:")) {
        // Extract WABA Number (from field)
        const fromMatch = line.match(/"from":"([^"]+)"/);
        if (fromMatch) {
          const wabaNumber = fromMatch[1];
          wabaNumberCounts[wabaNumber] = (wabaNumberCounts[wabaNumber] || 0) + 1;
        }

        // Extract Campaign ID from msg_id
        const msgIdMatch = line.match(/"msg_id":"([^_"]+)_/);
        if (msgIdMatch) {
          const campaignId = msgIdMatch[1];
          campaignIdCounts[campaignId] = (campaignIdCounts[campaignId] || 0) + 1;
        }

        // Extract Template Name
        const templateNameMatch = line.match(/"name":"([^"]+)"/);
        if (templateNameMatch) {
          const templateName = templateNameMatch[1];
          templateNameCounts[templateName] = (templateNameCounts[templateName] || 0) + 1;
        }
      }
    }

    return {
      totalRecords,
      wabaNumberStats: Object.entries(wabaNumberCounts).map(([number, count]) => ({ number, count })).sort((a, b) => b.count - a.count),
      campaignIdStats: Object.entries(campaignIdCounts).map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
      templateNameStats: Object.entries(templateNameCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    };
  }
}