/** Pages name the scripts their scripts import, so the browser asks for them all at once. Without it, each one is
    found only when the one before it arrives: a whole wait for a far-away server before any clip is asked for. */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const IMPORT = /(?:\bfrom|\bimport)\s*["'](\.\/[^"']+\.js)["']/g;

export default function preloadModules() {
  return {
    name: 'preload-modules',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        const importsOf = async (url, found) => {
          const code = await readFile(path.join(root, url), 'utf8').catch(() => '');
          for (const [, file] of code.matchAll(IMPORT)) {
            const next = path.posix.join(path.posix.dirname(url), file);
            if (!found.has(next)) {
              found.add(next);
              await importsOf(next, found);
            }
          }
        };
        const pages = (await readdir(root, { recursive: true })).filter((file) => file.endsWith('.html'));
        for (const page of pages) {
          const html = await readFile(path.join(root, page), 'utf8');
          const own = [...html.matchAll(/<script[^>]*type="module"[^>]*src="(\/_astro\/[^"]+\.js)"/g)].map(([, url]) => url);
          const found = new Set();
          for (const url of own) await importsOf(url, found);
          const links = [...found].filter((url) => !own.includes(url)).map((url) => `<link rel="modulepreload" href="${url}">`);
          if (links.length) await writeFile(path.join(root, page), html.replace('</head>', () => `${links.join('')}</head>`));
        }
      },
    },
  };
}
