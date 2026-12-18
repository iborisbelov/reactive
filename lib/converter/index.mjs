// React (web) -> React Native (Expo) converter built on deterministic AST codemods.
// Input: Map<relativePath, string>. Output: { files: Map, report: {...} }
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
import * as t from '@babel/types';
import postcss from 'postcss';
import cssToRN from 'css-to-react-native';
import path from 'node:path';

const traverse = _traverse.default || _traverse;
const generate = _generate.default || _generate;
const transformCss = cssToRN.default || cssToRN;

const VIEW_TAGS = new Set(['div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'aside', 'form', 'ul', 'ol', 'li', 'figure', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'fieldset', 'dl', 'dt', 'dd']);
// Inline on the web: inside running text they stay on the same line, so they join the surrounding <Text>.
const INLINE_TEXT_TAGS = new Set(['span', 'strong', 'em', 'b', 'i', 'a', 'small', 'code', 'label']);
const TEXT_TAGS = new Set(['span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'strong', 'em', 'b', 'i', 'small', 'code', 'pre', 'blockquote', 'a', 'figcaption', 'legend']);
const HEADING_SIZE = { h1: 32, h2: 26, h3: 22, h4: 18, h5: 16, h6: 14 };
const DROP_ATTRS = new Set(['htmlFor', 'tabIndex', 'role', 'target', 'rel', 'type', 'name', 'id', 'alt', 'loading', 'autoComplete']);
const UNSUPPORTED_STYLE = new Set(['cursor', 'transition', 'boxShadow', 'userSelect', 'outline', 'pointerEvents', 'listStyle', 'textDecoration', 'boxSizing', 'whiteSpace', 'objectFit', 'gridTemplateColumns']);
// Style props that CSS inherits down the tree. RN only inherits them Text → Text, so they are copied onto the Text nodes.
const TEXT_STYLE_PROPS = new Set(['color', 'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'fontVariant', 'letterSpacing', 'lineHeight', 'textAlign', 'textTransform', 'textDecorationLine', 'textDecorationColor', 'textDecorationStyle', 'textShadowColor', 'textShadowOffset', 'textShadowRadius', 'writingDirection']);
// String-returning methods: `{price.toFixed(2)}` is text.
const TEXT_METHODS = new Set(['toFixed', 'toString', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'toDateString', 'toTimeString', 'toISOString', 'toUpperCase', 'toLowerCase', 'trim', 'trimStart', 'trimEnd', 'join', 'padStart', 'padEnd', 'replace', 'replaceAll', 'repeat', 'charAt', 'substring', 'toPrecision', 'format']);
const UNSUPPORTED_INPUTS = new Set(['checkbox', 'radio', 'range', 'file', 'date', 'datetime-local', 'time', 'color', 'submit', 'reset', 'button', 'hidden']);
const WEB_ONLY_DEPS = new Set(['react-dom', 'react-scripts', 'vite', '@vitejs/plugin-react', 'web-vitals', '@testing-library/react', '@testing-library/jest-dom', '@testing-library/user-event', 'react-router-dom', 'tailwindcss', 'postcss', 'autoprefixer', 'eslint', 'eslint-config-react-app', 'typescript', '@types/react-dom']);
// Versions bundled with Expo SDK 54 (expo/bundledNativeModules.json).
const EXTRA_DEPS = { 'expo-image': '~3.0.11', 'expo-sqlite': '~16.0.10' };

const CODE_RE = /\.(jsx?|tsx?)$/;
const WEB_STORAGE_MODULE = 'webStorage.js';

export function convertProject(inputFiles) {
  const out = new Map();
  const report = { converted: [], copied: [], skipped: [], warnings: [], notes: [], deps: {}, entry: null };
  const files = normalizeRoot(inputFiles);
  const flags = { webStorage: false, svgImages: false, formsWired: 0 };

  // 1. Parse every CSS file into RN style objects keyed by class name.
  const cssModules = new Map();
  for (const [p, src] of files) {
    if (p.endsWith('.css')) cssModules.set(p, cssToStyles(src, p, report));
  }

  // 2. Convert code files.
  let entry = null;
  for (const [p, src] of files) {
    if (p.startsWith('node_modules/') || p.startsWith('build/') || p.startsWith('dist/')) continue;
    if (CODE_RE.test(p)) {
      if (/(^|\/)(setupTests|reportWebVitals|vite\.config|.*\.test)\.[jt]sx?$/.test(p)) { report.skipped.push(p); continue; }
      try {
        const r = convertFile(src, p, cssModules, report, flags);
        if (r.isEntry) { entry = { path: p, app: r.appImport }; report.skipped.push(p + ' (web entry → replaced by index.js)'); continue; }
        out.set(p, r.code);
        report.converted.push(p);
      } catch (e) {
        report.warnings.push(`${p}: parse failed (${e.message.split('\n')[0]}), copied as-is`);
        out.set(p, src);
      }
    } else if (p.endsWith('.css') || p === 'package.json' || p.endsWith('.html') || p.startsWith('public/')) {
      report.skipped.push(p);
    } else if (/\.(png|jpe?g|gif|webp|svg|json|md|ttf|otf)$/.test(p)) {
      out.set(p, src); report.copied.push(p);
    }
  }

  // 3. Expo scaffolding.
  if (flags.webStorage) {
    out.set(WEB_STORAGE_MODULE, WEB_STORAGE_SOURCE);
    report.deps['expo-sqlite'] = EXTRA_DEPS['expo-sqlite'];
    report.notes.push(`localStorage / sessionStorage → ${WEB_STORAGE_MODULE} (persistent storage via expo-sqlite/kv-store, same synchronous API)`);
  }
  if (flags.svgImages) {
    report.deps['expo-image'] = EXTRA_DEPS['expo-image'];
    report.notes.push('SVG images are rendered with expo-image (React Native <Image> cannot draw SVG)');
  }
  if (flags.formsWired) report.notes.push(`${flags.formsWired} <form onSubmit> handler(s) wired to the submit button's onPress and the inputs' onSubmitEditing`);
  const appModule = resolveAppModule(entry, out);
  report.entry = appModule;
  const pageBg = [...cssModules.values()].map(m => m.pageBg).find(Boolean) || '#ffffff';
  out.set('Root.js', rootSource(appModule.replace(CODE_RE, ''), pageBg));
  Object.assign(report.deps, ROOT_DEPS);
  report.root = 'Root.js';
  report.pageBg = pageBg;
  report.notes.push(`Root.js wraps the app: safe areas (notch, status bar), the page background ${pageBg} and page scrolling`);
  out.set('index.js', `import { registerRootComponent } from 'expo';\nimport Root from './Root';\n\nregisterRootComponent(Root);\n`);
  out.set('app.json', JSON.stringify({ expo: { name: 'converted-app', slug: 'converted-app', version: '1.0.0', orientation: 'portrait' } }, null, 2) + '\n');
  out.set('babel.config.js', `module.exports = function (api) {\n  api.cache(true);\n  return { presets: ['babel-preset-expo'] };\n};\n`);
  out.set('package.json', buildPackageJson(files.get('package.json'), report));
  out.set('CONVERSION_REPORT.md', renderReport(report));
  return { files: out, report };
}

// Versions bundled with Expo SDK 54.
const ROOT_DEPS = { 'react-native-safe-area-context': '~5.6.0', 'expo-status-bar': '~3.0.8' };

// The browser gives a web app a scrolling page, a background and room around the notch for free; on a phone the
// root of the app has to ask for each of them.
function rootSource(appPath, bg) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(bg) ? bg.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : null;
  const dark = hex ? (() => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 140; })() : false;
  return `// Generated by reactive.to: the app shell. A browser gives a web page a scrolling viewport, a background and
// room around the notch for free; on a phone the root of the app has to set them up.
import { ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import App from './${appPath}';

const PAGE_BACKGROUND = ${JSON.stringify(bg)};

export default function Root() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: PAGE_BACKGROUND }}>
        <StatusBar style="${dark ? 'light' : 'dark'}" />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <App />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
`;
}

const WEB_STORAGE_SOURCE = `// Generated by reactive.to: the web Storage API for React Native.
// localStorage persists through expo-sqlite's synchronous key-value store; sessionStorage lives in memory.
import Storage from 'expo-sqlite/kv-store';

export const localStorage = {
  getItem: key => Storage.getItemSync(String(key)),
  setItem: (key, value) => Storage.setItemSync(String(key), String(value)),
  removeItem: key => { Storage.removeItemSync(String(key)); },
  clear: () => { Storage.clearSync(); },
  key: index => Storage.getKeyByIndexSync(index),
  get length() { return Storage.getLengthSync(); },
};

const memory = new Map();
export const sessionStorage = {
  getItem: key => (memory.has(String(key)) ? memory.get(String(key)) : null),
  setItem: (key, value) => { memory.set(String(key), String(value)); },
  removeItem: key => { memory.delete(String(key)); },
  clear: () => { memory.clear(); },
  key: index => [...memory.keys()][index] ?? null,
  get length() { return memory.size; },
};
`;

// Strip a single top-level folder (zip of "my-app/...").
function normalizeRoot(files) {
  const keys = [...files.keys()].filter(k => !k.startsWith('__MACOSX/'));
  const first = keys[0]?.split('/')[0];
  const shared = first && keys.every(k => k.startsWith(first + '/'));
  const res = new Map();
  for (const k of keys) res.set(shared ? k.slice(first.length + 1) : k, files.get(k));
  return res;
}

const PAGE_SELECTOR = /^(html|body|:root|#root|#app|#__next)$/;
const VH_RE = /^(\d+(?:\.\d+)?)d?vh$/;

function cssToStyles(src, file, report) {
  const styles = {};
  let pageBg = null, fullHeightBg = null;
  const block = new Set(); // classes with display: block/flex/grid (never part of an inline text run)
  let root;
  try { root = postcss.parse(src); } catch (e) { report.warnings.push(`${file}: CSS parse error`); return { styles, block }; }
  root.walkRules(rule => {
    if (rule.parent?.type === 'atrule') return; // media queries etc.
    const bgDecl = () => { let v = null; rule.walkDecls(/^background(-color)?$/, d => { const c = d.value.trim().split(/\s+/)[0]; if (/^(#|rgb|hsl|[a-z]+$)/i.test(c) && !/^(none|transparent|inherit|initial|url)/i.test(c)) v = c; }); return v; };
    if (rule.selectors.some(sel => PAGE_SELECTOR.test(sel.trim()))) pageBg = bgDecl() || pageBg;
    for (const sel of rule.selectors) {
      const m = sel.trim().match(/^\.([A-Za-z_][\w-]*)$/);
      if (!m) continue;
      const key = toKey(m[1]);
      const decls = [];
      rule.walkDecls(d => decls.push([d.prop, d.value.replace(/\s*!important/, '')]));
      for (const [prop, value] of decls) {
        try { Object.assign(styles[key] ||= {}, transformCss([[prop, value]])); }
        catch { /* unsupported property (grid, transitions…) */ }
      }
      if (styles[key]) for (const k of Object.keys(styles[key])) if (UNSUPPORTED_STYLE.has(k)) delete styles[key][k];
      // Viewport units: React Native has none. A full-screen min-height/height becomes "fill the screen" (the
      // generated Root gives the app a screen-high scroll container); other vh values are dropped.
      const st = styles[key];
      if (st) for (const k of ['minHeight', 'height', 'maxHeight']) {
        const vh = typeof st[k] === 'string' && String(st[k]).match(VH_RE);
        if (!vh) continue;
        delete st[k];
        if (Number(vh[1]) >= 90 && k !== 'maxHeight') { st.flexGrow = 1; if (st.backgroundColor) fullHeightBg ||= st.backgroundColor; }
        else report.notes.push(`${file}: .${m[1]} ${k} ${vh[0]} dropped (no viewport units in React Native)`);
      }
    }
  });
  for (const [key, s] of Object.entries(styles)) {
    if (s.display && !String(s.display).startsWith('inline')) block.add(key);
    if (s.display === 'inline-flex') s.display = 'flex';
    if (s.display !== undefined && s.display !== 'flex' && s.display !== 'none') delete s.display; // block, inline, grid…
    // A CSS flex container lays out in a row by default; React Native defaults to column.
    if (s.display === 'flex' && !s.flexDirection) s.flexDirection = 'row';
  }
  return { styles, block, pageBg: pageBg || fullHeightBg };
}

const toKey = cls => cls.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()).replace(/[^\w]/g, '_');

function convertFile(src, file, cssModules, report, flags) {
  const ast = parse(src, { sourceType: 'module', plugins: ['jsx', 'typescript', 'classProperties', 'optionalChaining'] });
  const rnImports = new Set();
  const styles = {};
  const blockKeys = new Set();
  const textKeys = new Map(); // style key → generated key holding only its text props
  const storageUsed = new Set();
  const warned = new Set();
  let isEntry = false, appImport = null, usesExpoImage = false;
  const fileWarnings = []; // dropped if this turns out to be the web entry (main.jsx), which is replaced anyway
  const warn = msg => fileWarnings.push(`${file}: ${msg}`);
  const warnOnce = (key, msg) => { if (!warned.has(key)) { warned.add(key); warn(msg); } };

  // Text-only twin of a style key (e.g. styles.submit → styles.submitText = { color, fontWeight }).
  const textKey = key => {
    if (textKeys.has(key)) return textKeys.get(key);
    const subset = Object.fromEntries(Object.entries(styles[key] || {}).filter(([k]) => TEXT_STYLE_PROPS.has(k)));
    let name = null;
    if (Object.keys(subset).length) {
      name = key + 'Text';
      while (name in styles) name += '_';
      styles[name] = subset;
    }
    textKeys.set(key, name);
    return name;
  };
  const textOnly = e => {
    if (!e) return null;
    if (t.isMemberExpression(e) && t.isIdentifier(e.object, { name: 'styles' }) && t.isIdentifier(e.property)) {
      const k = textKey(e.property.name);
      return k ? t.memberExpression(t.identifier('styles'), t.identifier(k)) : null;
    }
    if (t.isArrayExpression(e)) {
      const els = e.elements.map(textOnly).filter(Boolean);
      return els.length ? (els.length === 1 ? els[0] : t.arrayExpression(els)) : null;
    }
    if (t.isConditionalExpression(e)) {
      const a = textOnly(e.consequent), b = textOnly(e.alternate);
      return a || b ? t.conditionalExpression(t.cloneNode(e.test, true), a || t.nullLiteral(), b || t.nullLiteral()) : null;
    }
    if (t.isLogicalExpression(e, { operator: '&&' })) {
      const r = textOnly(e.right);
      return r ? t.logicalExpression('&&', t.cloneNode(e.left, true), r) : null;
    }
    if (t.isObjectExpression(e)) {
      const props = e.properties.filter(pr => t.isObjectProperty(pr) && !pr.computed && TEXT_STYLE_PROPS.has(pr.key.name ?? pr.key.value));
      return props.length ? t.objectExpression(props.map(pr => t.cloneNode(pr, true))) : null;
    }
    return null; // props.style etc.: unknown at compile time
  };
  const styleAttr = exprs => t.jsxAttribute(t.jsxIdentifier('style'), t.jsxExpressionContainer(exprs.length === 1 ? exprs[0] : t.arrayExpression(exprs)));
  const makeText = (children, inherit) => {
    rnImports.add('Text');
    const attrs = inherit.length ? [styleAttr(inherit.map(e => t.cloneNode(e, true)))] : [];
    return t.jsxElement(t.jsxOpeningElement(t.jsxIdentifier('Text'), attrs), t.jsxClosingElement(t.jsxIdentifier('Text')), children);
  };

  traverse(ast, {
    ImportDeclaration(p) {
      const s = p.node.source.value;
      if (s.endsWith('.css')) {
        const cssPath = path.posix.normalize(path.posix.join(path.posix.dirname(file), s));
        const mod = cssModules.get(cssPath);
        if (mod) { Object.assign(styles, mod.styles); mod.block.forEach(k => blockKeys.add(k)); }
        p.remove();
      } else if (s === 'react-dom' || s === 'react-dom/client') {
        isEntry = true;
      } else if (s === 'react-router-dom') {
        warn('react-router-dom is not supported in React Native — migrate routes to @react-navigation/native');
      } else if (/^\.\/(App)(\.[jt]sx?)?$/.test(s)) {
        appImport = s;
      }
    },
    // Web globals that do not exist in React Native.
    MemberExpression(p) {
      const obj = p.node.object;
      if (!t.isIdentifier(obj) || p.scope.hasBinding(obj.name)) return;
      const prop = !p.node.computed && t.isIdentifier(p.node.property) ? p.node.property.name : null;
      if (obj.name === 'window' && (prop === 'localStorage' || prop === 'sessionStorage')) {
        storageUsed.add(prop);
        p.replaceWith(t.identifier(prop));
      } else if (obj.name === 'document') {
        warnOnce('document', 'uses the DOM (document.*) — not available in React Native, rewrite this part by hand');
      } else if (obj.name === 'window' && prop !== 'setTimeout' && prop !== 'clearTimeout' && prop !== 'setInterval' && prop !== 'clearInterval' && prop !== 'alert') {
        warnOnce('window', `uses window.${prop ?? '[…]'} — browser-only, check it on a device`);
      }
    },
    Identifier(p) {
      const n = p.node.name;
      if ((n === 'localStorage' || n === 'sessionStorage') && p.isReferencedIdentifier() && !p.scope.hasBinding(n)) storageUsed.add(n);
    },
    JSXElement(p) {
      const opening = p.node.openingElement;
      if (!t.isJSXIdentifier(opening.name)) return;
      const tag = opening.name.name;
      if (!/^[a-z]/.test(tag)) return; // custom components stay as-is

      const attrOf = n => opening.attributes.find(a => t.isJSXAttribute(a) && a.name.name === n);
      const typeAttr = attrOf('type');
      const inputType = typeAttr && t.isStringLiteral(typeAttr.value) ? typeAttr.value.value : null;
      if (tag === 'form') wireFormSubmit(p, opening, flags, warn);

      let rn = null;
      const clickable = !!attrOf('onClick');
      if (VIEW_TAGS.has(tag)) rn = clickable ? 'Pressable' : 'View';
      else if (TEXT_TAGS.has(tag)) rn = 'Text';
      else if (tag === 'img') rn = 'Image';
      else if (tag === 'button') rn = 'Pressable';
      else if (tag === 'input' || tag === 'textarea') {
        rn = 'TextInput';
        if (UNSUPPORTED_INPUTS.has(inputType)) warn(`<input type="${inputType}"> became a TextInput — use Switch / a picker / a Pressable instead`);
      }
      else if (tag === 'br') { p.replaceWith(t.jsxExpressionContainer(t.stringLiteral('\n'))); return; }
      else if (tag === 'hr') rn = 'View';
      else { warn(`<${tag}> has no React Native equivalent; replaced with <View>`); rn = 'View'; }

      let jsxName = rn;
      if (rn === 'Image' && isSvgSource(attrOf('src'), p.scope)) { jsxName = 'ExpoImage'; usesExpoImage = true; flags.svgImages = true; }
      else rnImports.add(rn);

      const attrs = [];
      let styleExprs = [];
      for (const a of opening.attributes) {
        if (!t.isJSXAttribute(a)) { attrs.push(a); continue; }
        const name = a.name.name;
        if (name === 'className') {
          styleExprs.push(...classNameToStyle(a.value, styles, warn));
        } else if (name === 'style') {
          if (t.isJSXExpressionContainer(a.value) && t.isObjectExpression(a.value.expression)) {
            a.value.expression.properties = a.value.expression.properties.filter(pr => !(t.isObjectProperty(pr) && UNSUPPORTED_STYLE.has(pr.key.name || pr.key.value)));
          }
          if (t.isJSXExpressionContainer(a.value)) styleExprs.push(a.value.expression);
        } else if (name === 'onClick') {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('onPress'), a.value));
        } else if (name === 'src' && rn === 'Image') {
          const v = t.isStringLiteral(a.value) ? a.value : a.value.expression;
          const isRequire = t.isIdentifier(v); // imported asset: import logo from './logo.png'
          attrs.push(t.jsxAttribute(t.jsxIdentifier('source'), t.jsxExpressionContainer(isRequire ? v : t.objectExpression([t.objectProperty(t.identifier('uri'), v)]))));
        } else if (name === 'href' && tag === 'a') {
          rnImports.add('Linking');
          const v = t.isStringLiteral(a.value) ? a.value : a.value.expression;
          attrs.push(t.jsxAttribute(t.jsxIdentifier('onPress'), t.jsxExpressionContainer(t.arrowFunctionExpression([], t.callExpression(t.memberExpression(t.identifier('Linking'), t.identifier('openURL')), [v])))));
        } else if (name === 'onChange' && rn === 'TextInput') {
          // keep handler signature: handler(event) with event.target.value
          const h = a.value.expression;
          attrs.push(t.jsxAttribute(t.jsxIdentifier('onChangeText'), t.jsxExpressionContainer(
            t.arrowFunctionExpression([t.identifier('text')], t.callExpression(h, [t.objectExpression([t.objectProperty(t.identifier('target'), t.objectExpression([t.objectProperty(t.identifier('value'), t.identifier('text'))]))])])))));
        } else if (name === 'disabled' && rn === 'TextInput') {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('editable'), t.jsxExpressionContainer(a.value ? t.unaryExpression('!', a.value.expression ?? t.booleanLiteral(true)) : t.booleanLiteral(false))));
        } else if (name === 'onSubmit' || name === 'onKeyDown' || name === 'onMouseEnter' || name === 'onMouseLeave') {
          warn(`${name} on <${tag}> dropped — no React Native equivalent`);
        } else if (name === 'type' && tag === 'input' && inputType === 'password') {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('secureTextEntry')));
        } else if (name === 'type' && tag === 'input' && (inputType === 'number' || inputType === 'tel' || inputType === 'email')) {
          attrs.push(t.jsxAttribute(t.jsxIdentifier('keyboardType'), t.stringLiteral({ number: 'decimal-pad', tel: 'phone-pad', email: 'email-address' }[inputType])));
        } else if (DROP_ATTRS.has(name) || name.startsWith('aria-') || name.startsWith('data-')) {
          // dropped silently
        } else {
          attrs.push(a);
        }
      }

      const extraStyle = [];
      if (HEADING_SIZE[tag]) extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('fontSize'), t.numericLiteral(HEADING_SIZE[tag])), t.objectProperty(t.identifier('fontWeight'), t.stringLiteral('700'))]));
      if (tag === 'hr') extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('height'), t.numericLiteral(1)), t.objectProperty(t.identifier('backgroundColor'), t.stringLiteral('#e5e7eb'))]));
      if (tag === 'button') {
        // Browsers centre a button's label; keep that unless the CSS positions it explicitly.
        const own = styleKeysIn(styleExprs).map(k => styles[k] || {});
        if (!own.some(s => 'textAlign' in s || 'alignItems' in s || 'justifyContent' in s)) {
          extraStyle.push(t.objectExpression([t.objectProperty(t.identifier('alignItems'), t.stringLiteral('center')), t.objectProperty(t.identifier('justifyContent'), t.stringLiteral('center'))]));
        }
      }

      // CSS text properties inherit through every element; RN only inherits them from Text to Text.
      const parentEl = p.findParent(q => q.isJSXElement())?.node;
      const inherited = parentEl?._rn && parentEl._rn !== 'Text' ? parentEl._inherit || [] : [];
      p.node._rn = rn;
      if (rn === 'Text') styleExprs = [...inherited, ...extraStyle, ...styleExprs];
      else {
        styleExprs = [...extraStyle, ...styleExprs];
        const own = textOnly(styleExprs.length > 1 ? t.arrayExpression(styleExprs) : styleExprs[0]);
        p.node._inherit = own ? [...inherited, own] : inherited;
      }
      if (styleExprs.length) attrs.push(styleAttr(styleExprs));

      opening.name = t.jsxIdentifier(jsxName);
      opening.attributes = attrs;
      if (rn === 'Image' || rn === 'TextInput') { opening.selfClosing = true; p.node.closingElement = null; p.node.children = []; }
      else if (p.node.closingElement) p.node.closingElement.name = t.jsxIdentifier(jsxName);
      else if (tag === 'hr') opening.selfClosing = true;

      // Strings are only legal inside <Text> in RN: group text runs into one <Text> each.
      if (rn !== 'Text' && rn !== 'Image' && rn !== 'TextInput') {
        const isFlex = styleKeysIn(styleExprs).some(k => styles[k]?.display === 'flex');
        const inlineChild = c => !isFlex && isInlineText(c, blockKeys);
        p.node.children = wrapTextChildren(p.node.children, p.scope, p.node._inherit, makeText, inlineChild);
      }
    },
  });

  if (isEntry) return { isEntry: true, appImport };
  report.warnings.push(...fileWarnings);

  const body = ast.program.body;
  const lastImport = () => body.findLastIndex(n => t.isImportDeclaration(n));
  // Add StyleSheet + react-native imports.
  const styleKeys = Object.keys(styles);
  const used = usedStyles(ast);
  if (styleKeys.length && used.size) {
    rnImports.add('StyleSheet');
    const obj = t.valueToNode(Object.fromEntries(styleKeys.filter(k => used.has(k)).map(k => [k, styles[k]])));
    body.push(t.variableDeclaration('const', [t.variableDeclarator(t.identifier('styles'), t.callExpression(t.memberExpression(t.identifier('StyleSheet'), t.identifier('create')), [obj]))]));
  }
  const imports = [];
  if (rnImports.size) imports.push(t.importDeclaration([...rnImports].sort().map(n => t.importSpecifier(t.identifier(n), t.identifier(n))), t.stringLiteral('react-native')));
  if (usesExpoImage) imports.push(t.importDeclaration([t.importSpecifier(t.identifier('ExpoImage'), t.identifier('Image'))], t.stringLiteral('expo-image')));
  if (storageUsed.size) {
    flags.webStorage = true;
    let rel = path.posix.relative(path.posix.dirname(file), WEB_STORAGE_MODULE.replace(CODE_RE, ''));
    if (!rel.startsWith('.')) rel = './' + rel;
    imports.push(t.importDeclaration([...storageUsed].sort().map(n => t.importSpecifier(t.identifier(n), t.identifier(n))), t.stringLiteral(rel)));
  }
  body.splice(lastImport() + 1, 0, ...imports);
  return { code: generate(ast, { retainLines: false, jsescOption: { minimal: true } }).code + '\n' };
}

// <form onSubmit={h}>: RN has no forms, so the submit button presses h and Enter in a field submits too.
function wireFormSubmit(p, opening, flags, warn) {
  const attr = opening.attributes.find(a => t.isJSXAttribute(a) && a.name.name === 'onSubmit');
  if (!attr || !t.isJSXExpressionContainer(attr.value)) return;
  const handler = attr.value.expression;
  const submit = () => t.arrowFunctionExpression([], t.callExpression(t.cloneNode(handler, true), [t.objectExpression([
    t.objectMethod('method', t.identifier('preventDefault'), [], t.blockStatement([])),
    t.objectMethod('method', t.identifier('stopPropagation'), [], t.blockStatement([])),
  ])]));
  let buttons = 0;
  p.traverse({
    JSXElement(q) {
      const o = q.node.openingElement;
      if (!t.isJSXIdentifier(o.name)) return;
      const has = n => o.attributes.some(a => t.isJSXAttribute(a) && a.name.name === n);
      const type = o.attributes.find(a => t.isJSXAttribute(a) && a.name.name === 'type');
      const typeVal = type && t.isStringLiteral(type.value) ? type.value.value : null;
      if (o.name.name === 'button' && (typeVal === null || typeVal === 'submit')) {
        if (has('onClick')) warn('submit <button> already has onClick — call the form\'s onSubmit handler from it by hand');
        else { o.attributes.push(t.jsxAttribute(t.jsxIdentifier('onClick'), t.jsxExpressionContainer(submit()))); buttons++; }
      } else if (o.name.name === 'input' && !UNSUPPORTED_INPUTS.has(typeVal) && !has('onSubmitEditing')) {
        o.attributes.push(t.jsxAttribute(t.jsxIdentifier('onSubmitEditing'), t.jsxExpressionContainer(submit())));
      }
    },
  });
  opening.attributes = opening.attributes.filter(a => a !== attr);
  if (buttons) flags.formsWired++;
  else warn('<form onSubmit> has no submit <button> in this component — call the handler from a Pressable by hand');
}

// What a JSX child expression renders: 'text' (string/number), 'node' (elements/nothing),
// 'mixed' (a conditional with both) or 'unknown'. Local variables and functions are followed.
function kindOf(e, scope, depth = 0) {
  if (!e || depth > 6) return 'unknown';
  if (t.isJSXElement(e) || t.isJSXFragment(e) || t.isNullLiteral(e) || t.isBooleanLiteral(e)) return 'node';
  if (t.isIdentifier(e, { name: 'undefined' })) return 'node';
  if (t.isStringLiteral(e) || t.isTemplateLiteral(e) || t.isNumericLiteral(e)) return 'text';
  if (t.isBinaryExpression(e) || (t.isUnaryExpression(e) && e.operator !== 'void')) return 'text';
  if (t.isParenthesizedExpression?.(e) || t.isTSAsExpression(e) || t.isTSNonNullExpression(e)) return kindOf(e.expression, scope, depth + 1);
  if (isChildrenRef(e)) return 'node';
  if (t.isConditionalExpression(e)) return combine(kindOf(e.consequent, scope, depth + 1), kindOf(e.alternate, scope, depth + 1));
  if (t.isLogicalExpression(e)) {
    if (e.operator === '&&') return kindOf(e.right, scope, depth + 1);
    return combine(kindOf(e.left, scope, depth + 1), kindOf(e.right, scope, depth + 1));
  }
  if (t.isCallExpression(e)) {
    const c = e.callee;
    if (t.isMemberExpression(c) && t.isIdentifier(c.property)) {
      const m = c.property.name;
      if (m === 'map' || m === 'flatMap') {
        const fn = e.arguments[0];
        const ret = (t.isArrowFunctionExpression(fn) || t.isFunctionExpression(fn)) ? returnKind(fn, scope, depth) : 'node';
        return ret === 'text' ? 'text' : 'node';
      }
      if (TEXT_METHODS.has(m)) return 'text';
    }
    if (t.isIdentifier(c)) {
      const b = scope.getBinding(c.name);
      const fn = b?.path.isFunctionDeclaration() ? b.path.node : b?.path.isVariableDeclarator() ? b.path.node.init : null;
      if (fn && (t.isFunction(fn))) return returnKind(fn, b.path.scope, depth);
    }
    return 'unknown';
  }
  if (t.isIdentifier(e)) {
    const b = scope.getBinding(e.name);
    if (b?.path.isVariableDeclarator() && b.constant && b.path.node.init && t.isIdentifier(b.path.node.id)) return kindOf(b.path.node.init, b.path.scope, depth + 1);
    return 'unknown';
  }
  return 'unknown';
}

function combine(a, b) {
  if (a === b) return a;
  if (a === 'node' || b === 'node') return 'mixed';
  if (a === 'mixed' || b === 'mixed') return 'mixed';
  return 'text'; // text + unknown: render inside <Text>
}

function returnKind(fn, scope, depth) {
  if (!t.isBlockStatement(fn.body)) return kindOf(fn.body, scope, depth + 1);
  const kinds = [];
  (function visit(stmts) {
    for (const s of stmts) {
      if (t.isReturnStatement(s)) kinds.push(s.argument ? kindOf(s.argument, scope, depth + 1) : 'node');
      else if (t.isIfStatement(s)) { visit([s.consequent]); if (s.alternate) visit([s.alternate]); }
      else if (t.isBlockStatement(s)) visit(s.body);
      else if (t.isSwitchStatement(s)) s.cases.forEach(c => visit(c.consequent));
    }
  })(fn.body.body);
  if (!kinds.length) return 'unknown';
  return kinds.reduce(combine);
}

const isChildrenRef = e => t.isIdentifier(e, { name: 'children' }) || (t.isMemberExpression(e) && t.isIdentifier(e.property, { name: 'children' }));

// Inside a non-Text element: consecutive text pieces (JSX text, string expressions) become one <Text>,
// conditionals mixing strings and elements get their string branches wrapped, stray whitespace is dropped.
function wrapTextChildren(children, scope, inherit = [], makeText, inlineChild = () => false) {
  const out = [];
  let run = [];
  const flush = () => {
    const trailing = [];
    while (run.length && t.isJSXText(run.at(-1)) && !run.at(-1).value.trim()) trailing.unshift(run.pop());
    if (run.length === 1 && t.isJSXElement(run[0])) out.push(run[0]); // a lone inline element needs no wrapper
    else if (run.length) out.push(makeText(run, inherit));
    out.push(...trailing.filter(w => w.value.includes('\n'))); // line breaks only format the code
    run = [];
  };
  const wrapBranches = e => {
    if (t.isConditionalExpression(e)) return t.conditionalExpression(e.test, wrapBranches(e.consequent), wrapBranches(e.alternate));
    if (t.isLogicalExpression(e)) return t.logicalExpression(e.operator, e.operator === '&&' ? e.left : wrapBranches(e.left), wrapBranches(e.right));
    const k = kindOf(e, scope);
    if (k === 'node') return e;
    if (k === 'mixed') return e; // nested too deep; leave as is
    return makeText([t.jsxExpressionContainer(e)], inherit);
  };
  for (const c of children) {
    if (t.isJSXText(c)) {
      if (c.value.trim() || run.length) run.push(c);
      // Whitespace with a line break is stripped by JSX and keeps the output readable; a bare " " would be a
      // string child, which RN rejects outside <Text>.
      else if (c.value.includes('\n')) out.push(c);
      continue;
    }
    if (t.isJSXExpressionContainer(c) && !t.isJSXEmptyExpression(c.expression)) {
      const k = kindOf(c.expression, scope);
      if (k === 'node' || k === 'mixed') guardAnd(c);
      if (k === 'node') { flush(); out.push(c); continue; }
      if (k === 'mixed') { flush(); out.push(t.jsxExpressionContainer(wrapBranches(c.expression))); continue; }
      run.push(c);
      continue;
    }
    if (inlineChild(c)) { run.push(c); continue; }
    flush();
    out.push(c);
  }
  flush();
  return out;
}

// `{error && <X/>}` renders "" (or 0 for `{list.length && …}`) when the left side is falsy: fine in a browser,
// a crash outside <Text> in React Native. Coerce such left sides to a boolean.
function guardAnd(container) {
  const e = container.expression;
  if (t.isLogicalExpression(e, { operator: '&&' }) && !isBooleanish(e.left)) {
    container.expression = t.logicalExpression('&&', t.unaryExpression('!', t.unaryExpression('!', e.left)), e.right);
  }
}

const BOOL_METHODS = new Set(['includes', 'some', 'every', 'has', 'startsWith', 'endsWith', 'test', 'isArray', 'hasOwnProperty']);
function isBooleanish(e) {
  if (t.isBooleanLiteral(e) || t.isUnaryExpression(e, { operator: '!' })) return true;
  if (t.isBinaryExpression(e)) return ['===', '!==', '==', '!=', '<', '>', '<=', '>=', 'instanceof', 'in'].includes(e.operator);
  if (t.isLogicalExpression(e)) return isBooleanish(e.left) && isBooleanish(e.right);
  if (t.isCallExpression(e) && t.isMemberExpression(e.callee) && t.isIdentifier(e.callee.property)) return BOOL_METHODS.has(e.callee.property.name);
  return false;
}

// <span>/<strong>/<a>… that is not made block-level by its class.
function isInlineText(c, blockKeys) {
  if (!t.isJSXElement(c) || !t.isJSXIdentifier(c.openingElement.name) || !INLINE_TEXT_TAGS.has(c.openingElement.name.name)) return false;
  const cls = c.openingElement.attributes.find(a => t.isJSXAttribute(a) && a.name.name === 'className');
  if (!cls) return true;
  const v = t.isStringLiteral(cls.value) ? cls.value.value : t.isJSXExpressionContainer(cls.value) && t.isStringLiteral(cls.value.expression) ? cls.value.expression.value : null;
  if (v === null) return false; // dynamic class: could be block
  return !v.split(/\s+/).filter(Boolean).some(k => blockKeys.has(toKey(k)));
}

function isSvgSource(attr, scope) {
  if (!attr) return false;
  const v = t.isStringLiteral(attr.value) ? attr.value : attr.value?.expression;
  if (t.isStringLiteral(v)) return /\.svg(\?|#|$)/i.test(v.value);
  if (t.isIdentifier(v)) {
    const b = scope.getBinding(v.name);
    const decl = b?.path.parentPath?.node;
    return b?.kind === 'module' && t.isImportDeclaration(decl) && /\.svg$/i.test(decl.source.value);
  }
  return false;
}

function styleKeysIn(exprs) {
  const keys = [];
  const visit = e => {
    if (!e) return;
    if (t.isMemberExpression(e) && t.isIdentifier(e.object, { name: 'styles' }) && t.isIdentifier(e.property)) keys.push(e.property.name);
    else if (t.isArrayExpression(e)) e.elements.forEach(visit);
    else if (t.isConditionalExpression(e)) { visit(e.consequent); visit(e.alternate); }
    else if (t.isLogicalExpression(e)) visit(e.right);
  };
  exprs.forEach(visit);
  return keys;
}

function usedStyles(ast) {
  const used = new Set();
  traverse(ast, { MemberExpression(p) { if (t.isIdentifier(p.node.object, { name: 'styles' }) && t.isIdentifier(p.node.property)) used.add(p.node.property.name); } });
  return used;
}

function classNameToStyle(value, styles, warn) {
  const ref = cls => {
    const k = toKey(cls);
    return styles[k] ? t.memberExpression(t.identifier('styles'), t.identifier(k)) : null;
  };
  if (t.isStringLiteral(value)) {
    return value.value.split(/\s+/).filter(Boolean).map(ref).filter(Boolean);
  }
  if (t.isJSXExpressionContainer(value)) {
    const e = value.expression;
    if (t.isStringLiteral(e)) return classNameToStyle(e, styles, warn);
    // `a ${cond ? 'b' : ''}` or cond ? 'x' : 'y'
    if (t.isConditionalExpression(e) && t.isStringLiteral(e.consequent) && t.isStringLiteral(e.alternate)) {
      const pick = s => { const r = classNameToStyle(s, styles, warn); return r.length ? t.arrayExpression(r) : t.nullLiteral(); };
      return [t.conditionalExpression(e.test, pick(e.consequent), pick(e.alternate))];
    }
    if (t.isTemplateLiteral(e)) {
      const out = [];
      e.quasis.forEach(q => out.push(...q.value.cooked.split(/\s+/).filter(Boolean).map(ref).filter(Boolean)));
      e.expressions.forEach(x => {
        if (t.isConditionalExpression(x) && t.isStringLiteral(x.consequent) && t.isStringLiteral(x.alternate)) {
          out.push(...classNameToStyle(t.jsxExpressionContainer(x), styles, warn));
        } else if (t.isLogicalExpression(x, { operator: '&&' }) && t.isStringLiteral(x.right)) {
          const r = classNameToStyle(x.right, styles, warn);
          if (r.length) out.push(t.logicalExpression('&&', x.left, t.arrayExpression(r)));
        }
      });
      return out;
    }
    warn('dynamic className could not be mapped to styles — review manually');
  }
  return [];
}

function resolveAppModule(entry, out) {
  if (entry?.app) {
    const base = path.posix.join(path.posix.dirname(entry.path), entry.app);
    const hit = [...out.keys()].find(k => k.replace(CODE_RE, '') === base.replace(CODE_RE, ''));
    if (hit) return hit;
  }
  return [...out.keys()].find(k => /(^|\/)App\.[jt]sx?$/.test(k)) || [...out.keys()].find(k => CODE_RE.test(k) && k !== WEB_STORAGE_MODULE) || 'App.js';
}

function buildPackageJson(orig, report) {
  let pkg = {};
  try { pkg = orig ? JSON.parse(orig) : {}; } catch { report.warnings.push('package.json: invalid JSON'); }
  const deps = {};
  for (const [k, v] of Object.entries(pkg.dependencies || {})) {
    if (WEB_ONLY_DEPS.has(k)) { if (k === 'react-router-dom') report.warnings.push('Dependency react-router-dom removed — add @react-navigation/native'); continue; }
    deps[k] = v;
  }
  Object.assign(deps, { expo: '~54.0.0', react: '19.1.0', 'react-native': '0.81.4' }, report.deps);
  return JSON.stringify({
    name: pkg.name || 'converted-app', version: pkg.version || '1.0.0', main: 'index.js',
    scripts: { start: 'expo start', android: 'expo run:android', ios: 'expo run:ios', web: 'expo start --web' },
    dependencies: deps,
    devDependencies: { 'babel-preset-expo': '~54.0.0' },
  }, null, 2) + '\n';
}

function renderReport(r) {
  const list = (items, empty) => items.map(w => `- ${w}`).join('\n') || empty;
  return `# Conversion report\n\nGenerated by reactive.to\n\n- Converted files: ${r.converted.length}\n- Copied assets: ${r.copied.length}\n- Skipped: ${r.skipped.length}\n- Warnings: ${r.warnings.length}\n- App entry: \`${r.entry}\`\n\n## Warnings\n\n${list(r.warnings, '_None_')}\n\n## Adapted automatically\n\n${list(r.notes, '_Nothing beyond the standard mappings_')}\n\n## Next steps\n\n\`\`\`bash\nnpm install\nnpx expo start\n\`\`\`\n`;
}
