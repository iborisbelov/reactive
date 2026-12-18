export default {
  serverExternalPackages: ['esbuild', 'adm-zip', 'nodemailer'],
  experimental: { serverActions: { bodySizeLimit: '20mb' } },
};
