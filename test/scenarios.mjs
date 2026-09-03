// Scenario suite. Runs the SHIPPED bookmarklet - extracted from index.html,
// exactly what a person drags - against one fixture per verdict the page
// documents, and enforces the page's central promise: no network requests.
//
//   npm test
//   KALBY_CHROMIUM=/path/to/chrome npm test
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';

const ROOT = new URL('..', import.meta.url).pathname;
const FIX = join(ROOT, 'test/fixtures');

const page = await readFile(join(ROOT, 'index.html'), 'utf8');
const href = page.match(/class="bm"[^>]*?href="(javascript:[^"]+)"/)[1];
const unescapeHtml = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const CODE = decodeURIComponent(unescapeHtml(href).slice('javascript:'.length));
if (CODE.length < 2000) { console.error('embedded bookmarklet looks empty - run npm run build'); process.exit(1); }

function serve(dir) {
  const srv = createServer(async (req, res) => {
    try {
      const body = await readFile(join(dir, req.url.split('?')[0].replace(/^\/+/, '')));
      res.writeHead(200, { 'content-type': extname(req.url) === '.html' ? 'text/html' : 'text/plain' });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

const a = await serve(FIX);
const b = await serve(FIX);   // a second origin, so the hosted-widget frame is truly cross-origin (hosted.html is generated here)
const A = `http://127.0.0.1:${a.address().port}`;
await writeFile(join(FIX, 'hosted.html'),
  `<!doctype html><html lang="en"><body><h1>Shop</h1><iframe src="http://127.0.0.1:${b.address().port}/frame.html" title="Chat messenger" style="width:300px;height:200px"></iframe></body></html>\n`);

const EXPECT = {
  'disclosed.html':   'Disclosure found',
  'undisclosed.html': 'No disclosure found',
  'borderline.html':  'Unclear disclosure',
  'nochat.html':      'No chat widget found on this page',
  'hosted.html':      'Widget found, but its text is sealed off',
  'marked.html':      'No chat widget found on this page',
  'disclose-installed.html': 'Kalby Disclose is installed (v1.0.0)',
};

const exe = process.env.KALBY_CHROMIUM;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let failed = 0;
const report = (ok, name, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra}`); };

async function run(fix, { dark = false } = {}) {
  const pg = await browser.newPage({ colorScheme: dark ? 'dark' : 'light' });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  let requests = 0; pg.on('request', () => requests++);
  await pg.goto(`${A}/${fix}`); await pg.waitForTimeout(400);
  const before = requests;
  await pg.evaluate(CODE); await pg.waitForTimeout(2000);
  const state = await pg.evaluate(() => {
    const p = document.getElementById('kalby-check-panel');
    if (!p) return { head: 'NO PANEL' };
    const cs = getComputedStyle(p);
    return {
      head: p.querySelector('div[style*="border-left"] div').textContent.trim(),
      rows: [...p.querySelectorAll('tr')].map(r => r.innerText.replace(/\s+/g, ' ')).join('|'),
      wordmark: p.textContent.includes('kalby') && p.textContent.includes('check'),
      fixHref: p.querySelector('a') ? p.querySelector('a').href : null,
      fixCode: p.querySelector('code') ? p.querySelector('code').textContent : '',
      bg: cs.backgroundColor, fg: cs.color, radius: cs.borderRadius,
    };
  });
  await pg.close();
  return { ...state, silent: requests === before, errs };
}

for (const [fix, want] of Object.entries(EXPECT)) {
  const r = await run(fix);
  report(r.head === want && r.silent && r.errs.length === 0, fix.padEnd(24) + r.head,
    (r.silent ? '' : '  [network!]') + (r.errs.length ? '  ' + r.errs : ''));
}

{ // the AI-marked content row counts elements
  const r = await run('marked.html');
  report(/AI-marked content 2 element/.test(r.rows), 'marked-content count');
}
{ // the fix points at the published Disclose, in both places
  const r = await run('undisclosed.html');
  report(r.fixHref === 'https://kalbydot.github.io/kalby.disclose/', 'fix link -> Disclose demo & guide');
  report(r.fixCode.includes('cdn.jsdelivr.net/gh/kalbydot/kalby.disclose@1.0.0/src/kalby-disclose.js'),
    'fix snippet -> pinned jsDelivr gh/ URL');
  report(r.wordmark, 'panel carries the kalby.check wordmark');
  report(r.radius === '0px', 'panel has square corners (brand)');
  report(r.bg === 'rgb(249, 249, 248)' && r.fg === 'rgb(24, 24, 24)', 'light: paper background, ink text');
}
{ // dark follows the system preference
  const r = await run('undisclosed.html', { dark: true });
  report(r.bg === 'rgb(24, 24, 24)' && r.fg === 'rgb(249, 249, 248)', 'dark: ink background, paper text');
}
{ // running it twice closes the panel
  const pg = await browser.newPage();
  await pg.goto(`${A}/nochat.html`);
  await pg.evaluate(CODE); await pg.waitForTimeout(300);
  await pg.evaluate(CODE); await pg.waitForTimeout(300);
  report(await pg.evaluate(() => !document.getElementById('kalby-check-panel')), 'second click closes the panel');
  await pg.close();
}

await browser.close(); a.close(); b.close();
console.log(failed ? `\n${failed} FAILURES` : '\nall scenario checks pass');
process.exit(failed ? 1 : 0);
