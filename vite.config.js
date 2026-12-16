import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// base './' lets the built game run from any folder or static host.
export default defineConfig({
  base: './',
  plugins: [vue()],
});
