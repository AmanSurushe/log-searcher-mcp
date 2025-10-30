import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { z } from 'zod';

@Injectable()
export class ListDatesTool {
  private readonly logBaseDir = '/home/aman-s/Documents/Nodejs_Logs/log-searcher-mcp';

  @Tool({
    name: 'list_available_log_dates',
    description: 'Lists all dates for which log files are available in both Callbacks and Incoming directories.',
    parameters: z.object({}),
  })
  async listDates() {
    const getDates = (logType: string) => {
      const dirPath = path.join(this.logBaseDir, logType);
      if (!fs.existsSync(dirPath)) {
        return [];
      }
      return fs.readdirSync(dirPath)
        .filter(file => file.endsWith('.gz'))
        .map(file => file.replace('.gz', ''))
        .sort();
    };

    const callbacksDates = getDates('Callbacks');
    const incomingDates = getDates('Incoming');

    return {
      callbacksDates,
      incomingDates,
    };
  }
}
