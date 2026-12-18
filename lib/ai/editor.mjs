// AI editor: applies a plain-language change request to a converted Expo project through Groq.
// The model returns whole-file rewrites as JSON; we validate paths and syntax before anything is written.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';

const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const CODE_RE = /\.(jsx?|tsx?)$/;
const EDITABLE_RE = /\.(jsx?|tsx?|json)$/;
const SKIP = new Set(['package-lock.json', 'babel.config.js', 'CONVERSION_REPORT.md']);
const MAX_CONTEXT_CHARS = 110_000;

const SYSTEM = `You edit an existing React Native app (Expo SDK 54, React 19, react-native 0.81).
You get the project files and a change request. Make exactly the requested change, keep everything else as is.

Rules:
- Use React Native primitives only: View, Text, Pressable, TextInput, Image, ScrollView, FlatList, Switch, StyleSheet. No HTML tags, no CSS files, no className.
- Every string or number rendered must be inside <Text>.
- Style with StyleSheet.create in the same file. Keep existing style names where you can.
- Do not add npm packages: only react, react-native, expo and what package.json already lists.
- To add a screen without a navigation library, add a component and switch between screens with useState in the parent.
- Return complete file contents for every file you change or create. Never return partial snippets or diffs.
- Paths are relative to the project root and must stay inside it. Do not touch index.js, app.json or babel.config.js unless asked.

Reply in exactly this format and nothing else:
SUMMARY: one or two sentences in the user's language describing what changed
<<<FILE src/App.jsx>>>
...entire new file content...
<<<END>>>
(repeat the FILE block for every changed or new file; to delete a file add a line: <<<DELETE src/Old.jsx>>>)`;

// Project files the model sees: all source files if they fit, otherwise the ones that match the request.
export function collectFiles(projDir, prompt) {
  const all = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.name === 'node_modules' || f.name.startsWith('__preview')) continue;
      const abs = path.join(d, f.name);
      if (f.isDirectory()) walk(abs);
      else if (EDITABLE_RE.test(f.name) && !SKIP.has(f.name)) all.push({ path: path.relative(projDir, abs).split(path.sep).join('/'), content: fs.readFileSync(abs, 'utf8') });
    }
  })(projDir);
  const total = all.reduce((n, f) => n + f.content.length, 0);
  if (total <= MAX_CONTEXT_CHARS) return all;
  const words = String(prompt).toLowerCase().match(/[a-zа-яё0-9]{3,}/gi) || [];
  const score = f => (/(^|\/)App\.[jt]sx?$/.test(f.path) ? 100 : 0) + words.filter(w => f.path.toLowerCase().includes(w) || f.content.toLowerCase().includes(w)).length;
  const picked = [];
  let size = 0;
  for (const f of [...all].sort((a, b) => score(b) - score(a))) {
    if (size + f.content.length > MAX_CONTEXT_CHARS) continue;
    picked.push(f); size += f.content.length;
  }
  return picked;
}

// The AI provider is over its rate limit even after waiting; nothing was changed or charged.
export class AiBusyError extends Error { constructor() { super('AI is busy right now. Nothing was changed and no credit was used. Try again in a minute.'); this.code = 'ai_busy'; } }

export async function requestEdit(projDir, prompt) {
  if (!process.env.GROQ_API_KEY) throw new Error('AI editor is not configured');
  const files = collectFiles(projDir, prompt);
  const user = `Project files:\n\n${files.map(f => `=== ${f.path}\n${f.content}`).join('\n\n')}\n\nChange request:\n${prompt}`;
  const body = JSON.stringify({ model: MODEL, temperature: 0.2, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }] });
  let res, data;
  for (let attempt = 0; ; attempt++) {
    res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body, signal: AbortSignal.timeout(120_000),
    });
    data = await res.json().catch(() => ({}));
    if (res.status !== 429 || attempt >= 2) break;
    // Rate limited (tokens per minute): wait as long as the provider asks, then try again.
    const hinted = Number(res.headers.get('retry-after')) || Number((data.error?.message || '').match(/try again in ([\d.]+)s/)?.[1]);
    await new Promise(r => setTimeout(r, Math.min(Math.max(hinted || 8, 2), 25) * 1000 + 500));
  }
  if (res.status === 429) throw new AiBusyError();
  if (!res.ok) { console.error('[editor] provider', res.status, data.error?.message); throw new Error(`AI request failed (${res.status})`); }
  return { ...validate(projDir, parseReply(data.choices?.[0]?.message?.content || '')), usage: data.usage || {} };
}

// SUMMARY line + <<<FILE path>>> ... <<<END>>> blocks + <<<DELETE path>>> lines.
function parseReply(text) {
  const files = [];
  const re = /<<<FILE\s+([^>\n]+?)\s*>>>\r?\n([\s\S]*?)\r?\n?<<<END>>>/g;
  for (let m; (m = re.exec(text));) files.push({ path: m[1].trim(), content: m[2].replace(/^```[\w-]*\r?\n/, '').replace(/\r?\n```\s*$/, '') + '\n' });
  const deleted = [...text.matchAll(/<<<DELETE\s+([^>\n]+?)\s*>>>/g)].map(m => m[1].trim());
  const summary = (text.match(/SUMMARY:\s*(.+)/) || [])[1];
  if (!files.length && !deleted.length) throw new Error('AI returned an unreadable answer, try rephrasing');
  return { summary, files, deleted };
}

function validate(projDir, out) {
  const root = path.resolve(projDir);
  const safe = p => {
    const abs = path.resolve(root, String(p || ''));
    if (!abs.startsWith(root + path.sep) || !EDITABLE_RE.test(abs) || SKIP.has(path.basename(abs))) throw new Error(`AI tried to write an invalid path: ${p}`);
    return path.relative(root, abs).split(path.sep).join('/');
  };
  const files = (Array.isArray(out.files) ? out.files : []).map(f => {
    const p = safe(f.path);
    const content = String(f.content ?? '');
    if (CODE_RE.test(p)) {
      try { parse(content, { sourceType: 'module', plugins: ['jsx', 'typescript', 'classProperties'] }); }
      catch (e) { throw new Error(`AI produced invalid code in ${p}: ${e.message.split('\n')[0]}`); }
    } else if (p.endsWith('.json')) {
      try { JSON.parse(content); } catch { throw new Error(`AI produced invalid JSON in ${p}`); }
    }
    return { path: p, content };
  });
  const deleted = (Array.isArray(out.deleted) ? out.deleted : []).map(safe);
  if (!files.length && !deleted.length) throw new Error('AI did not change anything, try being more specific');
  return { summary: String(out.summary || 'Updated the project.').slice(0, 500), files, deleted };
}

// Credits for one edit: 1, plus 1 for every 12k tokens beyond the first 12k.
export const editCost = usage => Math.max(1, Math.ceil((usage.total_tokens || 0) / 12_000));
