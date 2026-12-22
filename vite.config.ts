import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** scheme://host[:port] only; an invalid URL yields '' and the app shows a config error at runtime. */
function originOf(url: string | undefined): string {
  return /^https?:\/\/[^/?#\s'";@]+/i.exec(url?.trim() ?? '')?.[0] ?? '';
}

/**
 * Injects a Content-Security-Policy <meta> into the production build only
 * (the dev server needs inline scripts / websockets for HMR).
 * connect-src is limited to the configured webhook's and Supabase's origins.
 */
function cspPlugin(webhookUrl: string | undefined, supabaseUrl: string | undefined): Plugin {
  const webhookOrigin = originOf(webhookUrl);
  const supabaseOrigin = originOf(supabaseUrl);
  // Supabase Auth uses https; realtime (if ever used) needs the matching wss:// origin.
  const supabaseWs = supabaseOrigin.replace(/^http/i, 'ws');
  const connect = ["'self'", webhookOrigin, supabaseOrigin, supabaseWs].filter(Boolean).join(' ');
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' blob: data:",
    `connect-src ${connect}`,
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
    plugins: [react(), tailwindcss(), cspPlugin(env.VITE_N8N_WEBHOOK_URL, env.VITE_SUPABASE_URL)],
    build: {
      sourcemap: false,
      // Accessory images in pics/ are fetch()ed at runtime; a data: URL would be blocked by connect-src.
      assetsInlineLimit: (filePath: string) => (filePath.replace(/\\/g, '/').includes('/pics/') ? false : undefined),
    },
  };
});
