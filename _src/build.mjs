// Tiny static build: stitches shared partials into each page.
// Usage:  node _src/build.mjs   (writes the finished .html files to the project root)
//
// In a page:  <!--@head-->  <!--@chrome-->  <!--@footer-->  <!--@scripts-->
// Any file in _src/partials can be used this way, e.g. <!--@pack-->.
// Icons:      {{arrow}}  {{out}}  {{down}}  {{info}}  → inline <svg><use>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const partials = Object.fromEntries(
  readdirSync(join(here, 'partials')).filter((f) => f.endsWith('.html'))
    .map((f) => [f.slice(0, -5), readFileSync(join(here, 'partials', f), 'utf8').trimEnd()]),
);

for (const file of readdirSync(join(here, 'pages')).filter((f) => f.endsWith('.html'))) {
  let html = readFileSync(join(here, 'pages', file), 'utf8');
  const stitch = (s) => s.replace(/<!--@([\w-]+)-->/g, (m, k) => {
    if (!(k in partials)) throw new Error(`${file}: no partial called "${k}"`);
    return stitch(partials[k]);
  });
  html = stitch(html);
  html = html.replace(/\{\{(\w+)\}\}/g, (_, n) => `<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><use href="#i-${n}"/></svg>`);
  writeFileSync(join(root, file), html);
  console.log('built', file);
}
