import { Injectable } from '@nestjs/common';
import * as readline from 'readline';

@Injectable()
export class CallbacksStatsService {
  async analyzeLogStream(logStream: readline.Interface): Promise<any> {
    const mobileNumberCounts: { [key: string]: number } = {};
    const campaignIdCounts: { [key: string]: number } = {};
    let totalRecords = 0;

    for await (const line of logStream) {
      totalRecords++;
      // Example log line: 2025-08-06 05:30:02 info: 919833733311:moengage_send_callback_response_service ::: url: https://api-03.moengage.com/whatsapp/pinnacle/dlr ::: wamid: wamid.HBgMOTE4NDY3ODQ3MjU1FQIAERgSRThGRERGMEU0ODlCMzJGOUZFAA== ::: payload: {"statuses":[{"msg_id":"689204ab2495197a07dd4289_6720c70c14e82d4ca10cf2b2_17543999612","status":"read","timestamp":"1754438401","error":{"code":"","description":""}}]} ::: response: {"status":"success"}

      const mobileNumberMatch = line.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} info: (\d+):/);
      if (mobileNumberMatch) {
        const mobileNumber = mobileNumberMatch[1];
        mobileNumberCounts[mobileNumber] = (mobileNumberCounts[mobileNumber] || 0) + 1;
      }

      const msgIdMatch = line.match(/"msg_id":"([^"]+)"/);
      if (msgIdMatch) {
        const msgId = msgIdMatch[1];
        const campaignIdMatch = msgId.match(/^([^_]+)_/);
        if (campaignIdMatch) {
          const campaignId = campaignIdMatch[1];
          campaignIdCounts[campaignId] = (campaignIdCounts[campaignId] || 0) + 1;
        }
      }
    }

    return {
      totalRecords,
      mobileNumberStats: Object.entries(mobileNumberCounts).map(([number, count]) => ({ number, count })).sort((a, b) => b.count - a.count),
      campaignIdStats: Object.entries(campaignIdCounts).map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
    };
  }
}