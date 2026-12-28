import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiProduces } from '@nestjs/swagger';

export class LiveSwagger {
  static stream(): MethodDecorator {
    return applyDecorators(
      ApiOperation({
        summary: 'Server-Sent Events: reading, presence, alert-opened, alert-closed, command-changed, heartbeat',
      }),
      ApiProduces('text/event-stream'),
    );
  }
}
