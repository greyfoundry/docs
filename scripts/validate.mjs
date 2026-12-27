import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { validateManifest, validateProjectPaths } from './contract.mjs';

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--manifest')) {
  throw new Error('Usage: npm run validate -- --manifest /path/to/.greyfoundry/docs.json');
}
const paths = args.length
  ? [resolve(args[1])]
  : ['diszig', 'taviolo'].map(name => fileURLToPath(new URL(`../examples/${name}.docs.json`, import.meta.url)));
const manifests = paths.map(path => validateManifest(JSON.parse(readFileSync(path, 'utf8')), path));
validateProjectPaths(manifests);
console.log(`Validated ${manifests.length} manifest(s). Source files and renderer compatibility require integration checks.`);
