import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Injects a Content-Security-Policy <meta> into the production build only
 * (the dev server needs inline scripts / websockets for HMR).
 * connect-src is limited to the configured webhook's origin.
 */
function cspPlugin(webhookUrl: string | undefined): Plugin {
  // scheme://host[:port] only; an invalid URL yields '' and the app shows a config error at runtime.
  const webhookOrigin = /^https?:\/\/[^/?#\s'";]+/i.exec(webhookUrl?.trim() ?? '')?.[0] ?? '';
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' blob: data:",
    `connect-src 'self'${webhookOrigin ? ` ${webhookOrigin}` : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    "frame-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ');

  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml() {
      return [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
      ];
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  return {
    plugins: [react(), tailwindcss(), cspPlugin(env.VITE_N8N_WEBHOOK_URL)],
    build: {
      sourcemap: false,
    },
  };
});
