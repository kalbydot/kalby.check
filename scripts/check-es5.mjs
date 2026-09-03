// The bookmarklet runs on whatever browser the visitor has, not on whatever a
// bundler targets, so its source must stay ES5. A naive grep over the file
// flags backticks and arrows inside comments, so strip comments first —
// carefully, because "http://" is not a line comment.
import { readFile } from 'node:fs/promises';

const FILE = process.argv[2] ?? 'src/kalby-check.js';
const src = await readFile(FILE, 'utf8');

function stripComments(s) {
  let out = '', i = 0;
  let inS = null, inLine = false, inBlock = false, inRegex = false;
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (inLine) { if (c === '\n') { inLine = false; out += c; } else out += ' '; i++; continue; }
    if (inBlock) { if (c === '*' && n === '/') { inBlock = false; out += '  '; i += 2; }
                   else { out += c === '\n' ? c : ' '; i++; } continue; }
    if (inS) {
      out += c;
      if (c === '\\') { out += s[i + 1] ?? ''; i += 2; continue; }
      if (c === inS) inS = null;
      i++; continue;
    }
    if (inRegex) {
      out += c;
      if (c === '\\') { out += s[i + 1] ?? ''; i += 2; continue; }
      if (c === '/') inRegex = false;
      i++; continue;
    }
    if (c === '"' || c === "'" || c === '`') { inS = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { inLine = true; i += 2; continue; }
    if (c === '/' && n === '*') { inBlock = true; i += 2; continue; }
    // a '/' that follows an operator or '(' starts a regex literal, not a divide
    if (c === '/' && /[(,=:[!&|?{};+\-*%~^]\s*$/.test(out)) { inRegex = true; out += c; i++; continue; }
    out += c; i++;
  }
  return out;
}

// Backticks are checked against the stripped source too: a template literal in
// code is a violation, one in a comment is prose.
const RULES = [
  [/=>/, 'arrow function'],
  [/\bconst\s+[A-Za-z_$]/, 'const'],
  [/\blet\s+[A-Za-z_$]/, 'let'],
  [/`/, 'template literal'],
  [/\?\./, 'optional chaining'],
  [/\.\.\./, 'spread / rest'],
  [/\bclass\s+[A-Za-z_$]/, 'class'],
  [/\basync\b|\bawait\b/, 'async / await'],
  [/\?\?/, 'nullish coalescing'],
];

const code = stripComments(src);
const lines = code.split('\n');
const hits = [];
lines.forEach((line, idx) => {
  for (const [re, name] of RULES) {
    if (re.test(line)) hits.push({ line: idx + 1, name, text: src.split('\n')[idx].trim().slice(0, 90) });
  }
});

if (hits.length) {
  for (const h of hits) {
    console.error(`${FILE}:${h.line}  ${h.name}\n    ${h.text}`);
    if (process.env.GITHUB_ACTIONS) {
      console.error(`::error file=${FILE},line=${h.line}::${h.name} is not ES5 (see CONTRIBUTING.md)`);
    }
  }
  process.exit(1);
}
console.log(`${FILE}: ES5 clean (${lines.length} lines checked, comments excluded)`);
