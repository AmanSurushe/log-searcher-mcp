import { Injectable } from '@nestjs/common';

@Injectable()
export abstract class BaseMcpTool {
  protected createSuccessResponse(result: any) {
    return {
      content: [
        {
          type: 'text',
          text: typeof result === 'string' ? result : JSON.stringify(result)
        }
      ]
    };
  }

  protected validateProtocolVersion(version: string): boolean {
    return version === '2024-11-05';
  }

  protected validateSchema(input: any, schema: any): boolean {
    // Basic schema validation
    if (!schema || !schema.properties) return true;
    
    for (const [key, prop] of Object.entries(schema.properties)) {
      if (schema.required?.includes(key) && input[key] === undefined) {
        throw new Error(`Missing required property: ${key}`);
      }
    }
    return true;
  }
}