import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readApiVersion } from '../utils/index.js';

const SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

const writeManifest = (dir: string, name: string, version: string): void => {
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, version }));
};

describe('readApiVersion', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'fleet-api-manifest-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('reads the semantic version of the API package manifest', () => {
    expect(readApiVersion()).toMatch(SEMVER_REGEX);
  });

  it('walks up from a compiled dist/src path to the API package manifest', () => {
    const compiledDir = join(root, 'dist', 'src', 'api-docs', 'utils');
    mkdirSync(compiledDir, { recursive: true });
    writeManifest(root, '@fleet/api', '9.8.7');
    writeManifest(join(root, 'dist'), 'some-other-package', '0.0.1');

    expect(readApiVersion(compiledDir)).toBe('9.8.7');
  });

  it('throws when no API package manifest exists above the start directory', () => {
    expect(() => readApiVersion(root)).toThrow('No @fleet/api package manifest found');
  });
});
