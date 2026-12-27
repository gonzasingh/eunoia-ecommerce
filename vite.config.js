import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'origen-publico',
      transformIndexHtml: (html) => html.replaceAll('__ORIGEN__', dominio ? `https://${dominio}` : ''),
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
        },
      },
    },
  },
});
