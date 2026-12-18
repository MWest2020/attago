import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // The fonts are bundled (src/main.tsx). AI Studio's template links Google Fonts in
        // index.html; if a push from AI Studio brings that back, drop it from the build so the
        // demo and the APK never call Google (AGENTS.md, Privacy).
        name: 'strip-google-fonts',
        transformIndexHtml(html: string): string {
          return html.replace(/\s*<link[^>]+(fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/g, '');
        },
      },
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          const rawUploads = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(rawUploads)) {
            fs.rmSync(rawUploads, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: [
                '**/android/**',
                '**/app/**',
                '**/docs/**',
                '**/gradle/**',
                '**/.aistudio/**',
              ],
            },
    },
  };
});
