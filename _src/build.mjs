// Tiny static build: stitches shared partials into each page.
// Usage:  node _src/build.mjs   (writes the finished .html files to the project root)
//
// In a page:  <!--@head-->  <!--@chrome-->  <!--@footer-->  <!--@scripts-->
// Header variant: put  <!--@hdr on-dark-->  anywhere in the page to give the header a class.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const part = (n) => readFileSync(join(here, 'partials', n + '.html'), 'utf8');
const partials = { head: part('head'), chrome: part('chrome'), footer: part('footer'), scripts: part('scripts') };

for (const file of readdirSync(join(here, 'pages')).filter((f) => f.endsWith('.html'))) {
  let html = readFileSync(join(here, 'pages', file), 'utf8');
  const hdr = (html.match(/<!--@hdr ([^>]*?)-->/) || [, ''])[1].trim();
  html = html.replace(/<!--@hdr [^>]*?-->\n?/, '');
  html = html.replace(/<!--@(head|chrome|footer|scripts)-->/g, (_, k) => partials[k]);
  html = html.replace('{{HDR_CLASS}}', hdr);
  writeFileSync(join(root, file), html);
  console.log('built', file);
}
