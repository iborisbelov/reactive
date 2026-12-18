import fs from 'node:fs';
import path from 'node:path';
import { convertProject } from '../lib/converter/index.mjs';
const dir = process.argv[2] || 'samples/todo-app';
const files = new Map();
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p) : files.set(path.relative(dir, p), fs.readFileSync(p, 'utf8')); } })(dir);
const { files: out, report } = convertProject(files);
for (const [p, c] of out) if (/\.js$/.test(p)) console.log(`\n===== ${p}\n${c}`);
console.log(report.warnings);
