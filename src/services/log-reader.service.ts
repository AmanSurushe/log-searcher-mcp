import { Injectable } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import * as fsp from 'fs/promises';
import * as zlib from 'zlib';
import * as readline from 'readline';

export interface MessageData {
  msgId: string;
  status: string;
  campaignId: string;
  wabaNumber?: string;
  template?: string;
  timestamp: string;
}

@Injectable()
export class LogReaderService {
  private readonly logBaseDir = '/home/aman-s/Documents/Nodejs_Logs/log-searcher-mcp';

  async listAvailableDates(): Promise<{ [key: string]: string[] }> {
    const result = {
      Callbacks: [] as string[],
      Incoming: [] as string[]
    };

    for (const type of ['Callbacks', 'Incoming'] as const) {
      try {
        const dirPath = path.join(this.logBaseDir, type);
        const files = await fsp.readdir(dirPath);
        result[type] = files
          .filter(f => f.endsWith('.gz') || f.endsWith('.txt'))
          .map(f => f.replace(/\.(gz|txt)$/, ''))
          .filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f));
      } catch (err) {
        console.error(`Error reading ${type} directory: ${err.message}`);
      }
    }

    return result;
  }

  async extractMessageData(line: string): Promise<MessageData | null> {
    try {
      // Try to extract JSON payload from log line
      const payloadMatch = line.match(/payload: ({.*?}) ::: /);
      if (payloadMatch) {
        const payload = JSON.parse(payloadMatch[1]);
        if (payload.statuses?.[0]) {
          const status = payload.statuses[0];
          return {
            msgId: status.msg_id,
            status: status.status,
            campaignId: status.msg_id?.split('_')[0],
            timestamp: status.timestamp,
            wabaNumber: line.split(':')[0].split(' ').pop(),
            template: payload.template?.name
          };
        }
      }
      
      // Try to parse template data (for incoming messages)
      if (line.includes('template')) {
        const templateMatch = line.match(/Payload received from Moengage: ({.*})$/);
        if (templateMatch) {
          const data = JSON.parse(templateMatch[1]);
          return {
            msgId: data.msg_id,
            status: 'sent',
            campaignId: data.msg_id?.split('_')[0],
            wabaNumber: data.from,
            template: data.template?.name,
            timestamp: new Date().getTime().toString()
          };
        }
      }

      return null;
    } catch (error) {
      console.warn('Error parsing log line:', error.message);
      return null;
    }
  }

  async getLogStream(logType: 'Callbacks' | 'Incoming', date: string): Promise<readline.Interface> {
    // Try gzipped file first
    const gzipPath = path.join(this.logBaseDir, logType, `${date}.gz`);
    const txtPath = path.join(this.logBaseDir, logType, `${date}.txt`);

    // Check which file exists
    let filePath: string;
    let useGzip = false;

    if (fs.existsSync(gzipPath)) {
      filePath = gzipPath;
      useGzip = true;
    } else if (fs.existsSync(txtPath)) {
      filePath = txtPath;
    } else {
      throw new Error(`No log file found for ${logType} on ${date}`);
    }

    try {
      const fileStream = fs.createReadStream(filePath);
      let inputStream: NodeJS.ReadableStream = fileStream;

      if (useGzip) {
        const gunzip = zlib.createGunzip();
        fileStream.on('error', (err) => {
          console.error(`Error reading file: ${err.message}`);
          fileStream.destroy();
          gunzip.end();
        });

        gunzip.on('error', (err) => {
          console.error(`Error unzipping file: ${err.message}`);
          fileStream.destroy();
          gunzip.end();
        });

        inputStream = fileStream.pipe(gunzip);
      }

      return readline.createInterface({
        input: inputStream,
        crlfDelay: Infinity,
      });
    } catch (err) {
      console.error(`Error with file ${filePath}: ${err.message}`);
      throw err;
    }
  }

  async getSampleLines(logType: 'Callbacks' | 'Incoming', date: string, limit = 5): Promise<string[]> {
    const lines: string[] = [];
    const stream = await this.getLogStream(logType, date);
    
    try {
      for await (const line of stream) {
        lines.push(line);
        if (lines.length >= limit) {
          break;
        }
      }
    } finally {
      stream.close();
    }

    return lines;
  }
}