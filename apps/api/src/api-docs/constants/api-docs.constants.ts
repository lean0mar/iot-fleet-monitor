export const API_DOCS = {
  TITLE: 'IoT Fleet Monitor API',
  DESCRIPTION: 'Backend of the IoT fleet monitor',
  PATH: 'docs',
} as const;

export const API_PACKAGE_NAME = '@fleet/api';
export const API_MANIFEST_FILE = 'package.json';

export const API_DOCS_MESSAGES = {
  MANIFEST_NOT_FOUND: (startDir: string): string => `No ${API_PACKAGE_NAME} package manifest found above ${startDir}`,
} as const;
