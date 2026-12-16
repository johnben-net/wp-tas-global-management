// Puts all data files into one file, which the dashboard reads. Thus, new records make no new code necessary.
import type { Plugin } from 'vite';
import { isIn } from '../src/model/register.ts';
import { REGISTER_FILE, type RegisterFile } from '../src/model/register-file.ts';
import { readFiles } from './read-files.ts';

/** With sample data, the dashboard shows airlines that are not in the role-play, with the real tables. */
async function read(isSample: boolean): Promise<RegisterFile> {
  const files = readFiles('.');
  if (!isSample) return { files: Object.fromEntries(files), date: null };
  const { SAMPLE_DATE, sampleWorld } = await import('../tests/sample-world.ts');
  const tables = new Map([...files].filter(([path]) => isIn('tables', path)));
  const sample = sampleWorld(tables);
  return { files: Object.fromEntries(sample), date: SAMPLE_DATE };
}

export function registerFile(isSample: boolean): Plugin {
  return {
    name: 'register-file',
    configureServer({ middlewares }) {
      middlewares.use(`/${REGISTER_FILE}`, async (_, answer) => {
        answer.setHeader('content-type', 'application/json');
        answer.end(JSON.stringify(await read(isSample)));
      });
    },
    async generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: REGISTER_FILE,
        source: JSON.stringify(await read(isSample)),
      });
    },
  };
}
