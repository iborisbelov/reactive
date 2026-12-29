// Uploaded projects are bundled on the server: they must not be able to pull in files from outside their folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import AdmZip from 'adm-zip';
import { processJob } from '../lib/pipeline.mjs';
import { bundleForSnack } from '../lib/snack.mjs';

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'reactive-confine-')));
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
fs.writeFileSync(path.join(root, '.env.production'), 'SMTP_PASS=LEAKED');
fs.writeFileSync(path.join(root, 'secret.json'), '{"k":"LEAKED"}');
fs.writeFileSync(path.join(root, 'secret.txt'), 'LEAKED');
fs.writeFileSync(path.join(root, 'secret.svg'), '<svg>LEAKED</svg>');
fs.writeFileSync(path.join(root, 'secret.png'), 'LEAKED');

let n = 0;
function upload(line, files = {}) {
  const dir = path.join(root, `job${n++}`);
  fs.mkdirSync(dir);
  const zip = new AdmZip();
  const add = (name, text) => zip.addFile(`app/${name}`, Buffer.from(text));
  add('package.json', '{"name":"app","dependencies":{"react":"19"}}');
  add('src/main.jsx', 'import { createRoot } from "react-dom/client";\nimport App from "./App";\ncreateRoot(document.getElementById("root")).render(<App />);\n');
  add('src/App.jsx', `${line}\nexport default function App() { return <div><p>{JSON.stringify(s)}</p></div>; }\n`);
  for (const [name, text] of Object.entries(files)) add(name, text);
  zip.writeZip(path.join(dir, 'upload.zip'));
  return dir;
}

const ATTACKS = {
  'text attribute': `import s from '${root}/.env.production' with { type: 'text' };`,
  'absolute json': `import s from '${root}/secret.json';`,
  'absolute txt': `import s from '${root}/secret.txt';`,
  'absolute svg': `import s from '${root}/secret.svg';`,
  'absolute png': `import s from '${root}/secret.png';`,
  'relative path': `import s from '../../../secret.json';`,
  'require': `const s = require('${root}/secret.json');`,
};
for (const [name, line] of Object.entries(ATTACKS)) {
  test(`preview refuses to read outside the project: ${name}`, async () => {
    const dir = upload(line);
    await assert.rejects(processJob(dir), e => /outside the project/.test(e.message) && !e.message.includes('LEAKED'));
    assert.equal(fs.existsSync(path.join(dir, 'preview.html')), false);
  });
  test(`phone preview refuses to read outside the project: ${name}`, async () => {
    const dir = upload(line);
    await processJob(dir).catch(() => {}); // writes output/ before the preview is refused
    await assert.rejects(bundleForSnack(path.join(dir, 'output'), 'src/App.jsx'), /outside the project/);
  });
}

test('files inside the project still bundle', async () => {
  const dir = upload(`import s from './data.json';`, { 'src/data.json': '{"k":"MINE"}' });
  await processJob(dir);
  assert.match(fs.readFileSync(path.join(dir, 'preview.html'), 'utf8'), /MINE/);
  assert.match((await bundleForSnack(path.join(dir, 'output'), 'src/App.jsx')).code, /MINE/);
});
