// Security regression tests for /ciudad/ (single-file static page, hash-based CSP).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'ciudad', 'index.html'), 'utf8');
const csp = (html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/) || [])[1];
const hash = (s) => "'sha256-" + createHash('sha256').update(s).digest('base64') + "'";
const script = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1];
const style = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1];

test('ciudad: only the expected file is shipped', () => {
  assert.deepEqual(readdirSync(join(root, 'ciudad')), ['index.html']);
});
test('ciudad: strict CSP with matching hashes', () => {
  assert.ok(csp);
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /connect-src 'none'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'none'/);
  assert.match(csp, /form-action 'none'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*|http:/);
  assert.ok(csp.includes(hash(script)), 'script hash mismatch');
  assert.ok(csp.includes(hash(style)), 'style hash mismatch');
});
test('ciudad: no dangerous APIs, no external resources, no storage', () => {
  assert.equal((html.match(/<script/g) || []).length, 1);
  assert.doesNotMatch(script, /innerHTML|outerHTML|eval\(|new Function|document\.write|fetch\(|XMLHttpRequest|localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(html, /\ssrc="https?:/);
  const links = [...html.matchAll(/<a [^>]*href="(https?:[^"]+)"[^>]*>/g)];
  assert.ok(links.length >= 2);
  for (const [tag, url] of links) {
    assert.match(url, /^https:\/\/(github\.com\/Hsoja|www\.linkedin\.com\/in\/)/, 'link host not allow-listed: ' + url);
    assert.match(tag, /rel="noopener noreferrer"/);
  }
  assert.doesNotMatch(html, /\sstyle="/);
});
