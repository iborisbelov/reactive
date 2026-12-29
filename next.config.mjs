export default {
  serverExternalPackages: ['esbuild', 'adm-zip', 'snack-sdk'],
  experimental: { serverActions: { bodySizeLimit: '20mb' } },
  // Pages from the time Reactive had accounts and payments.
  redirects: () => [
    ...['/login', '/account', '/settings', '/billing'].map(source => ({ source, destination: '/dashboard', permanent: false })),
    { source: '/refunds', destination: '/terms', permanent: false },
  ],
};
