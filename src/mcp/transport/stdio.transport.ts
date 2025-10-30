import { Injectable } from '@nestjs/common';
import * as readline from 'readline';

@Injectable()
export class StdioTransport {
  private rl: readline.Interface;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false
    });
  }

  async onMessage(callback: (message: string) => Promise<void>): Promise<void> {
    this.rl.on('line', async (line) => {
      try {
        await callback(line);
      } catch (error) {
        console.error('Error processing message:', error);
        const errorResponse = {
          jsonrpc: '2.0',
          error: {
            code: -32700,
            message: 'Parse error'
          },
          id: null
        };
        console.log(JSON.stringify(errorResponse));
      }
    });

    this.rl.on('close', () => {
      process.exit(0);
    });
  }

  async send(message: string): Promise<void> {
    console.log(message);
  }
}
