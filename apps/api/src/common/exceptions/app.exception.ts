import { HttpException } from '@nestjs/common';
import type { IAppError } from '../interfaces/index.js';

export class AppException extends HttpException {
  readonly code: string;

  constructor(error: IAppError) {
    super({ statusCode: error.status, code: error.code, message: error.message }, error.status);
    this.code = error.code;
  }
}
