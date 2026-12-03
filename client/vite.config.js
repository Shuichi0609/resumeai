import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1500 }, // react-pdf is large but lazy-loaded on download only
  server: {
    port: 5173,
    // Forward /api calls to the Express backend so the browser never needs the API key.
    proxy: { '/api': 'http://localhost:3001' },
  },
});
