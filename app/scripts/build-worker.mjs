import { readdir, readFile, mkdir, writeFile, copyFile, rm } from 'node:fs/promises';
import { resolve, relative, extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

// A self-contained Worker preserves the established Vite app without depending
// on an undeclared runtime filesystem or asset binding.
const root = resolve(import.meta.dirname, '..');
const client = resolve(root, 'dist/client');
const generated = resolve(root, '.platform-build');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.geojson':'application/geo+json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.woff':'font/woff', '.woff2':'font/woff2', '.gpx':'application/gpx+xml', '.mp3':'audio/mpeg', '.m4a':'audio/mp4', '.ogg':'audio/ogg', '.wav':'audio/wav', '.ico':'image/x-icon', '.txt':'text/plain; charset=utf-8' };
const assets = {};
async function collect(dir) {
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    if (entry.name === '.vite') continue;
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) await collect(path);
    else {
      const bytes = await readFile(path);
      const url = '/' + relative(client, path).split('\\').join('/');
      const type = mime[extname(path)] || 'application/octet-stream';
      // Store audio in its original encoding for mobile media players' byte-range requests.
      const audio = type.startsWith('audio/');
      assets[url] = { data:(audio ? bytes : gzipSync(bytes, {level:9})).toString('base64'), type, immutable:url.startsWith('/assets/'), ...(audio ? {raw:true} : {}) };
    }
  }
}
await rm(resolve(root, 'dist/server'), {recursive:true,force:true});
await mkdir(generated, {recursive:true});
await collect(client);
// The GitHub Pages document and the native site load the same release.
// Only the built, public entry is published in this descriptor.
const manifest = JSON.parse(await readFile(resolve(client, '.vite/manifest.json'), 'utf8'));
const entry = manifest['index.html'];
if (!entry?.isEntry || !assets['/' + entry.file] || !entry.css?.length ||
    !entry.css.every(path => assets['/' + path])) throw new Error('Incomplete public app entry');
const descriptor = JSON.stringify({module: entry.file, styles: entry.css});
assets['/entry.json'] = {
  data: gzipSync(descriptor).toString('base64'), type: mime['.json'], immutable: false,
};
await writeFile(resolve(generated, 'assets.ts'), 'export default ' + JSON.stringify(assets) + ';\n');
await build({entryPoints:[resolve(root, 'worker/index.ts')],outfile:resolve(root, 'dist/server/index.js'),bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'none'});
await mkdir(resolve(root, 'dist/.openai'), {recursive:true});
await copyFile(resolve(root, '.openai/hosting.json'), resolve(root, 'dist/.openai/hosting.json'));
console.log(`Worker built with ${Object.keys(assets).length} embedded public assets.`);
