// Marketing site and web app can live on different hosts (reactive.to and app.reactive.to).
// Locally both are the same origin.
export const appUrl = () => process.env.APP_URL || 'http://localhost:3000';
export const siteUrl = () => process.env.SITE_URL || appUrl();
