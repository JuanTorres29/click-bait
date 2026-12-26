/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One file with everything inside: it opens with a double click, from a USB stick, with no server.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  // Every file counts, also the ones that no test opens: that is where the holes are
  test: { coverage: { include: ['src/**/*.ts'], reportOnFailure: true } },
});
