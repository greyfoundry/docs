import { readFileSync } from 'node:fs';
import Ajv from 'ajv';

const schema = JSON.parse(readFileSync(new URL('../manifest.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv({ allErrors: true, strict: true });
const check = ajv.compile(schema);

export function validateManifest(value, label = 'manifest') {
  if (!check(value)) {
    throw new Error(`${label}: ${ajv.errorsText(check.errors, { separator: '; ' })}`);
  }
  return value;
}

export function validateProjectPaths(manifests) {
  const seen = new Set();
  for (const manifest of manifests) {
    validateManifest(manifest);
    if (!manifest.enabled) continue;
    if (seen.has(manifest.path)) throw new Error(`Duplicate project path: ${manifest.path}`);
    seen.add(manifest.path);
  }
}
