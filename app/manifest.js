export default function manifest() {
  return {
    name: 'Reactive — React to React Native', short_name: 'Reactive',
    description: 'Convert React web apps into React Native Expo apps.',
    start_url: 'https://app.reactive.to/dashboard', display: 'standalone',
    background_color: '#0b1015', theme_color: '#0b1015',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
