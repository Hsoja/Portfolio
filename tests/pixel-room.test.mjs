// Security regression tests for the /pixel-room/ page (static canvas animation).
// Run with: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, 'pixel-room', f), 'utf8');
const html = read('index.html');
const htmlCode = html.replace(/<!--[\s\S]*?-->/g, '');
const js = read('app.js');
const css = read('style.css');

const metaCsp = (html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/) || [])[1];
const parseCsp = (s) => Object.fromEntries(
  s.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
    const [name, ...values] = d.split(/\s+/);
    return [name, values.join(' ')];
  }),
);

test('pixel-room: only the expected files are shipped', () => {
  assert.deepEqual(readdirSync(join(root, 'pixel-room')).sort(), ['app.js', 'index.html', 'style.css']);
});

test('pixel-room: CSP meta is strict and matches the site policy', () => {
  assert.ok(metaCsp, 'missing CSP meta tag');
  const csp = parseCsp(metaCsp);
  assert.equal(csp['default-src'], "'none'");
  assert.equal(csp['script-src'], "'self'");
  assert.equal(csp['style-src'], "'self'");
  assert.equal(csp['connect-src'], "'none'");
  assert.equal(csp['object-src'], "'none'");
  assert.equal(csp['base-uri'], "'none'");
  assert.equal(csp['form-action'], "'none'");
  assert.doesNotMatch(metaCsp, /unsafe-inline|unsafe-eval|\*|http:/);
});

test('pixel-room: no inline scripts, inline styles or inline event handlers', () => {
  const scripts = [...htmlCode.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 1);
  assert.match(scripts[0][1], /src="app\.js"/);
  assert.equal(scripts[0][2].trim(), '');
  assert.doesNotMatch(htmlCode, /<style\b/i);
  assert.doesNotMatch(htmlCode, /\sstyle="/i);
  assert.doesNotMatch(htmlCode, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(htmlCode, /javascript:/i);
});

test('pixel-room: every resource and link is same-origin', () => {
  for (const [, url] of htmlCode.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    assert.doesNotMatch(url, /^(?:https?:|\/\/)/, `external URL: ${url}`);
  }
  assert.doesNotMatch(css, /url\(\s*["']?https?:/);
  assert.doesNotMatch(css, /@import/);
});

test('pixel-room: JavaScript has no dangerous sinks, network calls or storage', () => {
  const banned = [
    /\beval\s*\(/, /\bnew\s+Function\b/, /setTimeout\s*\(\s*['"`]/, /setInterval\s*\(\s*['"`]/,
    /\.innerHTML\b/, /\.outerHTML\b/, /insertAdjacentHTML/, /document\.write/,
    /\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /importScripts/,
    /localStorage/, /sessionStorage/, /document\.cookie/, /postMessage/, /window\.open/,
    /geolocation|getUserMedia|mediaDevices|Notification|serviceWorker/,
  ];
  for (const re of banned) assert.doesNotMatch(js, re, `banned pattern ${re}`);
  assert.match(js, /'use strict'/);
});

test('pixel-room: anti-clickjacking guard and reduced-motion support', () => {
  assert.match(js, /window\.top\s*!==\s*window\.self/);
  assert.match(css, /\.is-framed body\s*\{\s*display:\s*none/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(htmlCode, /id="toggle"/, 'pause control required (WCAG 2.2.2)');
});

test('pixel-room: no secrets or personal data', () => {
  const all = [html, js, css].join('\n');
  assert.doesNotMatch(all, /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{8,}/i);
  assert.doesNotMatch(all, /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/, 'e-mail address found');
  assert.doesNotMatch(all, /\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3}[\s.-]?\d{3,4}|\(\d{3}\)\s?\d{3}-\d{4}|\b\d{3}[-.]\d{3}[-.]\d{4}\b/, 'phone number found');
  assert.doesNotMatch(htmlCode, /Waterloo|Kitchener|Guelph|Toronto|Ontario|Canad[aá]/);
});

test('pixel-room: build script publishes exactly these three files', () => {
  const build = readFileSync(join(root, 'scripts', 'build.sh'), 'utf8');
  assert.match(build, /cp pixel-room\/index\.html pixel-room\/style\.css pixel-room\/app\.js _site\/pixel-room\//);
});
