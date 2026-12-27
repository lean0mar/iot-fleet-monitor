import { Injectable, type PipeTransform } from '@nestjs/common';
import { IDENTIFIER_REGEX } from '@fleet/contracts';
import { COMMON_ERRORS } from '../constants/index.js';
import { AppException } from '../exceptions/app.exception.js';

@Injectable()
export class DeviceIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!IDENTIFIER_REGEX.test(value)) throw new AppException(COMMON_ERRORS.INVALID_DEVICE_ID);
    return value;
  }
}
