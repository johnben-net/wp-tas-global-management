import { defineConfig } from 'vite';
import { registerFile } from './tools/register-file.ts';

export default defineConfig(({ mode }) => ({
  // GitHub Pages shows the dashboard in a folder with the name of the repository.
  base: './',
  plugins: [registerFile(mode === 'sample')],
}));
