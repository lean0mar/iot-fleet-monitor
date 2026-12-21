import { HttpStatus, type ValidationError } from '@nestjs/common';
import { COMMON_ERRORS } from '../constants/index.js';
import { AppException } from '../exceptions/app.exception.js';
import { collectConstraintMessages, findCatalogError, toValidationException } from '../utils/index.js';

const ERRORS: ValidationError[] = [
  { property: 'metric', constraints: { isIn: 'metric must be one of the following values: temperature, humidity' } },
  {
    property: 'range',
    children: [{ property: 'limit', constraints: { max: 'limit must not be greater than 100' } }],
  },
];

describe('validation utils', () => {
  it('collects the constraint messages of nested errors in order', () => {
    expect(collectConstraintMessages(ERRORS)).toEqual([
      'metric must be one of the following values: temperature, humidity',
      'limit must not be greater than 100',
    ]);
  });

  it('builds the catalog validation exception with the failing constraints as message', () => {
    const exception = toValidationException(ERRORS);

    expect(exception).toBeInstanceOf(AppException);
    expect(exception.getStatus()).toBe(HttpStatus.BAD_REQUEST);
    expect(exception.code).toBe(COMMON_ERRORS.VALIDATION.code);
    expect(exception.message).toBe(
      'metric must be one of the following values: temperature, humidity; limit must not be greater than 100',
    );
  });

  it('falls back to the catalog message when no constraint is reported', () => {
    expect(toValidationException([]).message).toBe(COMMON_ERRORS.VALIDATION.message);
  });

  it('answers the catalog error attached to a failing constraint', () => {
    const errors: ValidationError[] = [
      ...ERRORS,
      {
        property: 'deviceId',
        constraints: { matches: 'deviceId must match the identifier pattern' },
        contexts: { matches: COMMON_ERRORS.INVALID_DEVICE_ID },
      },
    ];

    const exception = toValidationException(errors);

    expect(findCatalogError(errors)).toEqual(COMMON_ERRORS.INVALID_DEVICE_ID);
    expect(exception.code).toBe(COMMON_ERRORS.INVALID_DEVICE_ID.code);
    expect(exception.message).toBe(COMMON_ERRORS.INVALID_DEVICE_ID.message);
  });

  it('ignores contexts that are not catalog errors', () => {
    expect(findCatalogError([{ property: 'metric', contexts: { isIn: { hint: 'temperature' } } }])).toBeUndefined();
  });
});
