import { Tool } from '@rekog/mcp-nest';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { LogReaderService } from '../services/log-reader.service';

@Injectable()
export class MessageLookupTool {
  constructor(private readonly logReader: LogReaderService) {}

  @Tool({
    name: 'msg_lookup',
    description: 'Find message details and transaction trace with limited output',
    parameters: z.object({
      msgId: z.string().min(1, 'Message ID cannot be empty'),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    }),
  })
  async lookupMessage(input: { msgId: string; date: string }) {
    const result = {
      messageDetails: null as any,
      transactionTrace: {
        incoming: [] as string[],
        callbacks: [] as string[]
      }
    };

    // Search in incoming logs
    const incomingStream = await this.logReader.getLogStream('Incoming', input.date);
    for await (const line of incomingStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data?.msgId === input.msgId) {
        result.messageDetails = data;
        result.transactionTrace.incoming.push(line.substring(0, 200));
        if (result.transactionTrace.incoming.length >= 5) break;
      }
    }

    // Search in callback logs
    const callbacksStream = await this.logReader.getLogStream('Callbacks', input.date);
    for await (const line of callbacksStream) {
      const data = await this.logReader.extractMessageData(line);
      if (data?.msgId === input.msgId) {
        if (!result.messageDetails) {
          result.messageDetails = data;
        }
        result.transactionTrace.callbacks.push(line.substring(0, 200));
        if (result.transactionTrace.callbacks.length >= 5) break;
      }
    }

    return {
      msgId: input.msgId,
      date: input.date,
      found: result.messageDetails !== null,
      details: result.messageDetails,
      trace: {
        incoming: result.transactionTrace.incoming.length > 0 ? 
          result.transactionTrace.incoming : 
          ['No incoming logs found'],
        callbacks: result.transactionTrace.callbacks.length > 0 ? 
          result.transactionTrace.callbacks : 
          ['No callback logs found']
      }
    };
  }
}
