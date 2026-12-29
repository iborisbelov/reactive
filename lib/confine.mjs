// Uploaded projects are bundled on the server, and a bundler inlines whatever a file imports. Without a limit,
// `import s from '/srv/app/.env' with { type: 'text' }` would put the server's secrets into the preview.
// This esbuild plugin lets a project read only its own folder and our installed packages.
// It must be the first plugin in the list.
import fs from 'node:fs';
import path from 'node:path';

const OUTSIDE = 'Imports from outside the project are not allowed';
const inside = (dir, file) => { const rel = path.relative(dir, file); return !!rel && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };

// Real path of `file` when it is in one of `dirs`, otherwise an error that doesn't say what is there.
export function assertInside(dirs, file) {
  let real;
  try { real = fs.realpathSync(file); } catch { throw new Error(OUTSIDE); }
  if (!dirs.some(d => inside(fs.realpathSync(d), real))) throw new Error(OUTSIDE);
  return real;
}

export const confine = (...dirs) => ({
  name: 'confine',
  setup(b) {
    b.onLoad({ filter: /.*/, namespace: 'file' }, a => {
      try { assertInside(dirs, a.path); } catch (e) { return { errors: [{ text: e.message }] }; }
      return undefined; // allowed: the next plugin or esbuild itself loads it
    });
  },
});

// The project's own tsconfig could "extend" a file anywhere on the disk, so it is not read at all.
export const NO_TSCONFIG = '{}';
