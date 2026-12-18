export default function manifest() {
  return {
    name: 'Reactive — React to React Native', short_name: 'Reactive',
    description: 'Convert React web apps into React Native Expo apps.',
    start_url: 'https://app.reactive.to/dashboard', display: 'standalone',
    background_color: '#f8f8f5', theme_color: '#171818',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
