import { randomUUID } from 'node:crypto';
import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { IApiErrorResponse } from '@fleet/contracts';
import type { Request, Response } from 'express';
import { COMMON_ERRORS, COMMON_MESSAGES } from '../constants/index.js';
import { AppException } from '../exceptions/app.exception.js';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      this.logger.error(COMMON_MESSAGES.NON_HTTP_EXCEPTION(host.getType()), this.describe(exception));
      return;
    }
    const http = host.switchToHttp();
    const correlationId = this.correlationIdOf(http.getRequest<Request>());
    const body: IApiErrorResponse = { ...this.toBody(exception), correlationId };
    if (body.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(COMMON_MESSAGES.SERVER_ERROR(correlationId), this.describe(exception));
    }
    http.getResponse<Response>().status(body.statusCode).json(body);
  }

  private correlationIdOf(request: Request): string {
    const { id } = request;
    return typeof id === 'string' || typeof id === 'number' ? String(id) : randomUUID();
  }

  private describe(exception: unknown): string {
    return exception instanceof Error ? (exception.stack ?? exception.message) : String(exception);
  }

  private toBody(exception: unknown): IApiErrorResponse {
    if (exception instanceof AppException) {
      return { statusCode: exception.getStatus(), code: exception.code, message: exception.message };
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const message =
        typeof response === 'object' && response !== null && 'message' in response
          ? [response.message].flat().join('; ')
          : exception.message;
      return { statusCode: status, code: HttpStatus[status] ?? COMMON_ERRORS.UNKNOWN_HTTP_STATUS.code, message };
    }
    const { status, code, message } = COMMON_ERRORS.INTERNAL;
    return { statusCode: status, code, message };
  }
}
