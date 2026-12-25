import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One file with everything inside: it opens with a double click, from a USB stick, with no server.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
});
