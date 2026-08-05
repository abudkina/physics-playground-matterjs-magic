import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Относительные пути — корректно и локально, и на GitHub Pages (/physics-playground-matterjs-magic/)
  base: './',
  server: {
    port: 5288,
    strictPort: true,
    open: false,
  },
  preview: {
    port: 5288,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    // GitHub Pages: Settings → Pages → Deploy from branch → /docs
    outDir: 'docs',
    emptyOutDir: false,
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: {
          matter: ['matter-js'],
        },
      },
    },
  },
  worker: {
    format: 'es',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/unit/**/*.{test,spec}.ts'],
  },
});
