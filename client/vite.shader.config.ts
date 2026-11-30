import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/static/shader/',
  build: {
    outDir: '../public/static/shader',
    emptyOutDir: true,
    rollupOptions: {
      input: 'src/shaderMount.tsx',
      output: {
        entryFileNames: 'scene.js',
        assetFileNames: (info) =>
          info.name && info.name.endsWith('.css') ? 'scene.css' : 'assets/[name]-[hash][extname]',
      },
    },
  },
});
