// A strict stand-in for `react-native`, used by scripts/check-native.mjs. It renders to plain HTML but enforces
// the rules that crash a real device and that react-native-web silently tolerates:
//  - a string or number rendered outside <Text> ("Text strings must be rendered within a <Text> component")
//  - a `display` value React Native does not know (block, grid, inline…)
import React from 'react';

const isString = c => typeof c === 'string' || typeof c === 'number';

function checkChildren(name, children) {
  React.Children.forEach(children, c => {
    if (isString(c)) throw new Error(`Text strings must be rendered within a <Text> component: ${JSON.stringify(String(c))} inside <${name}>`);
    if (React.isValidElement(c) && c.type === React.Fragment) checkChildren(name, c.props.children);
  });
}

function checkStyle(name, style) {
  if (!style) return;
  if (Array.isArray(style)) return style.forEach(s => checkStyle(name, s));
  if (typeof style !== 'object') return;
  if ('display' in style && !['flex', 'none', 'contents'].includes(style.display)) throw new Error(`Invalid style on <${name}>: display: ${JSON.stringify(style.display)}`);
}

function host(name, tag = 'div', { text = false, leaf = false } = {}) {
  const C = React.forwardRef(function Host({ children, style }, _ref) {
    checkStyle(name, style);
    const kids = typeof children === 'function' ? children({ pressed: false }) : children;
    if (leaf) return React.createElement(tag, { 'data-rn': name });
    if (!text) checkChildren(name, kids);
    return React.createElement(tag, { 'data-rn': name }, kids);
  });
  C.displayName = name;
  return C;
}

export const View = host('View');
export const SafeAreaView = host('SafeAreaView');
export const ScrollView = host('ScrollView');
export const Pressable = host('Pressable');
export const TouchableOpacity = host('TouchableOpacity');
export const Text = host('Text', 'span', { text: true });
export const TextInput = host('TextInput', 'input', { leaf: true });
export const Image = host('Image', 'img', { leaf: true });
export const Switch = host('Switch', 'input', { leaf: true });
export const ActivityIndicator = host('ActivityIndicator', 'div', { leaf: true });
export const StyleSheet = { create: s => s, flatten: s => (Array.isArray(s) ? Object.assign({}, ...s.flat(Infinity).filter(Boolean)) : s || {}), hairlineWidth: 1 };
export const Linking = { openURL: async () => {} };
export const Platform = { OS: 'ios', select: o => o.ios ?? o.native ?? o.default };
export const Dimensions = { get: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }) };
export const Alert = { alert: () => {} };
export const AppRegistry = { registerComponent: () => {}, runApplication: () => {} };
export const BackHandler = { addEventListener: () => ({ remove() {} }) };
export const Appearance = { getColorScheme: () => 'light', addChangeListener: () => ({ remove() {} }) };
export const PixelRatio = { get: () => 3, getFontScale: () => 1, roundToNearestPixel: n => n };
export const useColorScheme = () => 'light';
export const useWindowDimensions = () => Dimensions.get();
export const FlatList = host('FlatList');
export const KeyboardAvoidingView = host('KeyboardAvoidingView');
export const Modal = host('Modal');
// Animated: values hold numbers, animations finish at once (the check renders a single frame).
class AnimatedValue {
  constructor(v) { this._v = v; }
  setValue(v) { this._v = v; }
  interpolate() { return this; }
  __getValue() { return this._v; }
}
const anim = (v, cfg) => ({ start: cb => { v.setValue(cfg.toValue); cb && cb({ finished: true }); }, stop() {} });
export const Animated = {
  Value: AnimatedValue,
  timing: anim, spring: anim,
  parallel: list => ({ start: cb => { list.forEach(a => a.start()); cb && cb({ finished: true }); }, stop() {} }),
  sequence: list => ({ start: cb => { list.forEach(a => a.start()); cb && cb({ finished: true }); }, stop() {} }),
  createAnimatedComponent: C => C,
  View, Text, Image,
};
export const PanResponder = { create: () => ({ panHandlers: {} }) };
export const Keyboard = { addListener: () => ({ remove() {} }), dismiss() {} };
