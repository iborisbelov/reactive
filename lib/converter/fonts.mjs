// Google Fonts used by the web project → @expo-google-fonts packages loaded by Root.js.
// A phone has no CSS @import: without this the app silently falls back to the system font.
const FACE = { 100: '100Thin', 200: '200ExtraLight', 300: '300Light', 400: '400Regular', 500: '500Medium', 600: '600SemiBold', 700: '700Bold', 800: '800ExtraBold', 900: '900Black' };
const NAMED = { thin: 100, extralight: 200, light: 300, normal: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };

// "family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800" (css2) or "family=Inter:400,700i|Lora" (css)
function parseUrl(url) {
  const out = [];
  const query = url.replace(/&amp;/g, '&').split('?')[1] || '';
  for (const part of query.split('&')) {
    if (!part.startsWith('family=')) continue;
    for (const spec of decodeURIComponent(part.slice(7)).split('|')) {
      const [name, axes = ''] = spec.split(':');
      const family = name.replace(/\+/g, ' ').trim();
      if (!/^[A-Za-z0-9 ]+$/.test(family)) continue;
      const weights = new Set(); let italic = false;
      const [keys, tuples] = axes.includes('@') ? axes.split('@') : [null, axes];
      const at = keys ? keys.split(',').indexOf('wght') : 0;
      if (keys && /\bital\b/.test(keys)) italic = true;
      for (const tuple of (tuples || '').split(keys ? ';' : ',')) {
        if (!keys && /i(talic)?$/.test(tuple)) italic = true;
        const w = keys ? tuple.split(',')[at] : tuple.replace(/i(talic)?$/, '');
        const range = w && w.match(/^(\d+)\.\.(\d+)$/);
        if (range) for (let n = 100; n <= 900; n += 100) { if (n >= +range[1] && n <= +range[2]) weights.add(n); }
        else if (/^\d+$/.test(w || '')) weights.add(Math.min(900, Math.max(100, Math.round(+w / 100) * 100)));
      }
      if (!weights.size) weights.add(400);
      out.push({ family, available: [...weights].sort((a, b) => a - b), italic });
    }
  }
  return out;
}

export function findFonts(files) {
  const urls = [], text = [];
  for (const [p, src] of files) {
    if (typeof src !== 'string' || /(^|\/)(node_modules|dist|build)\//.test(p)) continue;
    if (/\.(css|html?)$/.test(p)) for (const m of src.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/https:\/\/fonts\.googleapis\.com\/css2?\?[^"')\s]+/g)) urls.push(m[0]);
    if (/\.(css|[jt]sx?)$/.test(p)) text.push(src);
  }
  const found = new Map();
  for (const url of urls) for (const f of parseUrl(url)) {
    const old = found.get(f.family);
    if (old) { old.available = [...new Set([...old.available, ...f.available])].sort((a, b) => a - b); old.italic ||= f.italic; } else found.set(f.family, { ...f });
  }
  if (!found.size) return null;
  const code = text.join('\n');
  // Weights the app asks for; the usual four are always wanted.
  const wanted = new Set([400, 500, 600, 700]);
  for (const [name, n] of Object.entries(NAMED)) if (new RegExp(`(^|[\\s'"\`])font-${name}(?![\\w-])`, 'm').test(code)) wanted.add(n);
  for (const m of code.matchAll(/font-?weight['"]?\s*:\s*['"]?(\d00)/gi)) wanted.add(+m[1]);
  for (const m of code.matchAll(/:(ExtraBold|Black|Light|ExtraLight|Thin)\b/gi)) wanted.add(NAMED[m[1].toLowerCase()]);
  const italics = /(^|[\s'"`])italic(?![\w-])|font-?style['"]?\s*:\s*['"]?italic/im.test(code);
  const fonts = [...found.values()].map(f => ({
    family: f.family, name: f.family.replace(/ /g, ''), pkg: '@expo-google-fonts/' + f.family.toLowerCase().replace(/ /g, '-'),
    weights: f.available.filter(w => wanted.has(w)).length ? f.available.filter(w => wanted.has(w)) : [f.available[0]],
    italic: f.italic && italics,
  }));
  // The app's main font: the first loaded family named by a rule for the page or by App's own style.
  const rules = [];
  for (const [p, src] of files) {
    if (typeof src !== 'string') continue;
    if (p.endsWith('.css')) for (const m of src.matchAll(/(?:^|[}\s,;])(?:html|body|:root|\*|#root|@theme[^{]*)\s*(?:,[^{]*)?\{([^}]*)\}/g)) for (const d of m[1].matchAll(/(?:font-family|--font-(?:family|sans)|--default-font-family)\s*:\s*([^;]+)/g)) rules.push(d[1]);
    if (/(^|\/)App\.[jt]sx?$/.test(p)) for (const d of src.matchAll(/fontFamily:\s*(["'`])((?:(?!\1).)*)\1/g)) rules.push(d[2]);
  }
  const main = rules.map(r => fonts.find(f => r.includes(f.family))).find(Boolean) || fonts[0];
  return [main, ...fonts.filter(f => f !== main)];
}

const faces = f => f.weights.flatMap(w => [`${f.name}_${FACE[w]}`, ...(f.italic ? [`${f.name}_${FACE[w]}_Italic`] : [])]);

// For Root.js.
export const fontImports = fonts => fonts.flatMap(f => faces(f).map(x => `import { ${x} } from '${f.pkg}/${x.slice(f.name.length + 1)}';`)).join('\n');
export const fontMap = fonts => `{ ${fonts.flatMap(faces).join(', ')} }`;

// For reactiveWeb.js: <Text> and <TextInput> that pick the font file for their weight.
export const fontRuntime = fonts => String.raw`
// Each weight of a font is a file of its own on a phone ("PlusJakartaSans_700Bold"), and text only inherits from
// other text: every <Text> resolves its family and weight here. The first family is the app's main font.
const FONTS = ${JSON.stringify(fonts.map(({ family, name, weights, italic }) => ({ family, name, weights, italic })))};
const FACE = ${JSON.stringify(FACE)};
const GENERIC = /^(ui-)?monospace$|^(Menlo|Monaco|Consolas|Courier.*)$/i;
const ParentFont = createFontContext(null);
function fontOf(style, parent) {
  const flat = StyleSheet.flatten(style) || {};
  const names = String(flat.fontFamily || '').split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  const font = names.length ? FONTS.find(f => names.includes(f.family)) || (GENERIC.test(names[0]) ? null : FONTS[0]) : parent ? parent.font : FONTS[0];
  const w = flat.fontWeight ?? (parent ? parent.weight : 400);
  const weight = w === 'bold' ? 700 : w === 'normal' ? 400 : Number(w) || 400;
  const italic = flat.fontStyle ? flat.fontStyle === 'italic' : !!(parent && parent.italic);
  if (!font) return { font, weight, italic, style: null };
  if (globalThis.__cssFonts) return { font, weight, italic, style: { fontFamily: font.family, fontWeight: String(weight) } };
  const near = font.weights.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
  return { font, weight, italic, style: { fontFamily: font.name + '_' + FACE[near] + (italic && font.italic ? '_Italic' : ''), fontWeight: 'normal', fontStyle: italic && !font.italic ? 'italic' : 'normal' } };
}
export function FontText({ style, ...props }) {
  const f = fontOf(style, useFontContext(ParentFont));
  return <ParentFont.Provider value={f}><RNText {...props} style={f.style ? [style, f.style] : style} /></ParentFont.Provider>;
}
export function FontInput({ style, ...props }) {
  const f = fontOf(style, null);
  return <TextInput {...props} style={f.style ? [style, f.style] : style} />;
}
`;
export const fontCssUrl = fonts => 'https://fonts.googleapis.com/css2?' + fonts.map(f => `family=${f.family.replace(/ /g, '+')}:${f.italic ? `ital,wght@${[0, 1].flatMap(i => f.weights.map(w => `${i},${w}`)).join(';')}` : `wght@${f.weights.join(';')}`}`).join('&') + '&display=swap';
