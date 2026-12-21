import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { API_DOCS_MESSAGES, API_MANIFEST_FILE, API_PACKAGE_NAME } from '../constants/index.js';
import { ApiManifestSchema } from '../contracts/api-manifest.contract.js';

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));

const readManifestVersion = (dir: string): string | null => {
  const manifestPath = join(dir, API_MANIFEST_FILE);
  if (!existsSync(manifestPath)) return null;
  const manifest = ApiManifestSchema.safeParse(JSON.parse(readFileSync(manifestPath, 'utf8')));
  return manifest.success && manifest.data.name === API_PACKAGE_NAME ? manifest.data.version : null;
};

const findApiVersion = (dir: string): string | null => {
  const version = readManifestVersion(dir);
  if (version) return version;
  const parent = dirname(dir);
  return parent === dir ? null : findApiVersion(parent);
};

export const readApiVersion = (startDir: string = MODULE_DIR): string => {
  const version = findApiVersion(startDir);
  if (!version) throw new Error(API_DOCS_MESSAGES.MANIFEST_NOT_FOUND(startDir));
  return version;
};
