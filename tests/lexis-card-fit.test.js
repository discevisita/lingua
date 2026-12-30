'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'lexis/css/app.css'), 'utf8');
const app = fs.readFileSync(path.join(root, 'lexis/js/app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'lexis/index.html'), 'utf8');

test('Lexis card back scales long content to keep it inside the card', () => {
  assert.match(app, /function fitCardBack\(\)/);
  assert.match(app, /back\.scrollHeight<=back\.clientHeight\+1/);
  assert.match(app, /fitCardBack\(\);\$\('counter'\)/);
  assert.match(css, /\.card \.face\.back\s*\{[^}]*overflow:hidden!important/s);
  assert.match(css, /--card-fit-scale/);
  assert.match(css, /overflow-wrap:anywhere!important/);
  assert.match(html, /id="exampleAudio"/);
});
