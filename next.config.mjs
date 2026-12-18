export default {
  serverExternalPackages: ['esbuild', 'adm-zip'],
  experimental: { serverActions: { bodySizeLimit: '20mb' } },
};
