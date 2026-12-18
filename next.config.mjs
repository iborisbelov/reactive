export default {
  serverExternalPackages: ['esbuild', 'adm-zip', 'nodemailer', 'snack-sdk'],
  experimental: { serverActions: { bodySizeLimit: '20mb' } },
};
