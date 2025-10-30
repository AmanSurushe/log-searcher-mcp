import { Catch, ArgumentsHost, ExceptionFilter } from '@nestjs/common';

@Catch()
export class McpExceptionFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost) {
    const response = {
      jsonrpc: '2.0',
      error: {
        code: -32603,
        message: exception.message || 'Internal error',
        data: {
          stack: exception.stack
        }
      },
      id: null // We don't have access to the request ID here
    };

    console.log(JSON.stringify(response));
  }
}
