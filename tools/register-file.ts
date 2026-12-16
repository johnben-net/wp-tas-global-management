// Puts all data files into one file, which the dashboard reads. Thus, new records make no new code necessary.
import type { Plugin } from 'vite';
import { readFiles } from './read-files.ts';

const NAME = 'register.json';

/** With sample data, the dashboard shows airlines that are not in the role-play, with the real tables. */
async function read(isSample: boolean): Promise<string> {
  const files = readFiles('.');
  if (!isSample) return JSON.stringify({ files: Object.fromEntries(files), date: null });
  const { SAMPLE_DATE, sampleWorld } = await import('../tests/sample-world.ts');
  const tables = new Map([...files].filter(([path]) => path.startsWith('tables/')));
  const sample = sampleWorld(tables);
  return JSON.stringify({ files: Object.fromEntries(sample), date: SAMPLE_DATE });
}

export function registerFile(isSample: boolean): Plugin {
  return {
    name: 'register-file',
    configureServer({ middlewares }) {
      middlewares.use(`/${NAME}`, async (_, answer) => {
        answer.setHeader('Content-Type', 'application/json');
        answer.end(await read(isSample));
      });
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName: NAME, source: await read(isSample) });
    },
  };
}
