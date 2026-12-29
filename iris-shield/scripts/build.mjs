import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ExtensionBuilder } from './ExtensionBuilder.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const builder = new ExtensionBuilder(projectRoot);
await builder.build();
console.log('Iris Shield build completed.');
