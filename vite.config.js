import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/srikanthy/',
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@tsparticles') || id.includes('react-snowfall') || id.includes('falling-leaves')) {
            return 'vendor-effects';
          }
          if (id.includes('react-icons')) {
            return 'vendor-icons';
          }
          if (id.includes('react-bootstrap') || id.includes('@restart') || id.includes('@popperjs')) {
            return 'vendor-bootstrap';
          }
          if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
  preview: {
    port: 4173,
    host: '0.0.0.0',
  },
});
