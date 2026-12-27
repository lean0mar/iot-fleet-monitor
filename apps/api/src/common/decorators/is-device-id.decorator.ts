import { Matches } from 'class-validator';
import { IDENTIFIER_REGEX } from '@fleet/contracts';
import { COMMON_ERRORS } from '../constants/index.js';

export const IsDeviceId = (): PropertyDecorator =>
  Matches(IDENTIFIER_REGEX, { context: COMMON_ERRORS.INVALID_DEVICE_ID });
