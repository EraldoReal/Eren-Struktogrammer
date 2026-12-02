// Vite plugin: ships the Pyodide interpreter with the standard desktop app only.
//  - dev server: serves /pyodide/* straight from node_modules
//  - desktop build (`tauri build`): copies the files into dist/pyodide/
//  - website build and Exam Edition: nothing is added
import { createReadStream, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const FILES = {
  'pyodide.mjs': 'text/javascript',
  'pyodide.asm.js': 'text/javascript',
  'pyodide.asm.wasm': 'application/wasm',
  'python_stdlib.zip': 'application/zip',
  'pyodide-lock.json': 'application/json',
};

const NOTICE = `This folder contains Pyodide (https://github.com/pyodide/pyodide), licensed under the
Mozilla Public License 2.0, including CPython under the PSF License. The files are unmodified;
the source code is available at the address above.
`;

export function pyodideAssets({ env = process.env } = {}) {
  const exam = env.VITE_EXAM_EDITION === 'true';
  // The Tauri CLI sets TAURI_ENV_PLATFORM for its beforeBuildCommand / beforeDevCommand.
  const desktopBuild = Boolean(env.TAURI_ENV_PLATFORM) && !exam;
  const source = dirname(createRequire(import.meta.url).resolve('pyodide/package.json'));

  return {
    name: 'strukto-pyodide-assets',
    configureServer(server) {
      if (exam) return;
      server.middlewares.use('/pyodide', (req, res, next) => {
        const name = (req.url ?? '').split('?')[0].replace(/^\//, '');
        if (!Object.hasOwn(FILES, name)) return next();
        res.setHeader('Content-Type', FILES[name]);
        createReadStream(join(source, name)).pipe(res);
      });
    },
    generateBundle() {
      if (!desktopBuild) return;
      for (const name of Object.keys(FILES)) {
        this.emitFile({ type: 'asset', fileName: `pyodide/${name}`, source: readFileSync(join(source, name)) });
      }
      this.emitFile({ type: 'asset', fileName: 'pyodide/NOTICE.txt', source: NOTICE });
    },
  };
}
