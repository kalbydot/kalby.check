// Build: minify src/kalby-check.js, turn it into a javascript: URL, and embed
// that URL into index.html so the page can never ship a stale bookmarklet.
//
//   node scripts/build.mjs           build + embed
//   node scripts/build.mjs --check   build in memory and fail if index.html differs
//
// Outputs (gitignored): dist/kalby-check.min.js, dist/bookmarklet.url.txt
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { minify } from 'terser';

const CHECK = process.argv.includes('--check');
const SRC = 'src/kalby-check.js', PAGE = 'index.html';

const src = await readFile(SRC, 'utf8');
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const banner = src.match(/Kalby Check v([0-9.]+)/)?.[1];
const runtime = src.match(/var VERSION = "([0-9.]+)"/)?.[1];
if (banner !== pkg.version || runtime !== pkg.version) {
  console.error(`version mismatch: banner=${banner} VERSION=${runtime} package.json=${pkg.version}`);
  process.exit(1);
}

const out = await minify(src, {
  compress: { passes: 2 },
  mangle: true,
  format: { comments: /^!/ },   // keep the /*! banner: licence + version travel with the code
});
const min = out.code;
// The link must survive being pasted into a bookmark manager, so every byte
// outside the unreserved set is percent-encoded — including spaces and quotes.
const url = 'javascript:' + encodeURIComponent(min);

// Embed into the page: the drag button's href and the manual-install <pre>.
const escAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const escText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const page = await readFile(PAGE, 'utf8');
let next = page, hits = 0;
next = next.replace(/(<a class="bm"[^>]*?href=")javascript:[^"]*(")/, (_, a, b) => { hits++; return a + escAttr(url) + b; });
next = next.replace(/(<pre id="raw"[^>]*>)[\s\S]*?(<\/pre>)/, (_, a, b) => { hits++; return a + escText(url.slice(0, 160)) + '…' + b; });
next = next.replace(/(<span id="bm-size">)[^<]*(<\/span>)/, (_, a, b) => a + `${(min.length / 1024).toFixed(1)} kB` + b);
if (hits !== 2) { console.error(`expected to embed in 2 places, found ${hits}`); process.exit(1); }

if (CHECK) {
  if (next !== page) {
    console.error('index.html is out of date: run `npm run build` and commit the result');
    process.exit(1);
  }
  console.log(`index.html matches source (bookmarklet ${url.length} chars)`);
} else {
  await mkdir('dist', { recursive: true });
  await writeFile('dist/kalby-check.min.js', min);
  await writeFile('dist/bookmarklet.url.txt', url);
  await writeFile(PAGE, next);
  console.log(`minified ${src.length} -> ${min.length} bytes; bookmarklet URL ${url.length} chars; embedded into ${PAGE}`);
}
if (url.length > 60000) console.warn('WARNING: over 60k chars — some browsers truncate long bookmarklets');
