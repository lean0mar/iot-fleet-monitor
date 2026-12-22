import { COMMON_MESSAGES } from '../constants/index.js';

export const assertNever = (value: never): never => {
  throw new Error(COMMON_MESSAGES.UNEXPECTED_VARIANT(value));
};
