export const COMMON_MESSAGES = {
  NON_HTTP_EXCEPTION: (hostType: string): string => `Unhandled exception in a ${hostType} context`,
  SERVER_ERROR: (correlationId: string): string => `Request ${correlationId} failed with a server error`,
  UNEXPECTED_VARIANT: (value: unknown): string => `Unexpected variant ${JSON.stringify(value)}`,
} as const;
