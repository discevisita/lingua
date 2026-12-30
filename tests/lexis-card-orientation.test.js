'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'lexis/css/app.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'lexis/index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'lexis/js/app.js'), 'utf8');

test('Lexis card back remains readable instead of using mirrored 3D rotation', () => {
  assert.match(css, /\.card \.inner\s*\{[^}]*transform:\s*none!important/s);
  assert.match(css, /\.card \.inner\.flip\s*\{[^}]*transform:\s*none!important/s);
  assert.match(css, /\.card \.inner > \.face\.back\s*\{[^}]*opacity:\s*0/s);
  assert.match(css, /\.card \.inner\.flip > \.face\.back\s*\{[^}]*opacity:\s*1/s);
  assert.match(html, /class="face back"/);
  assert.match(app, /cardInner\.classList\.toggle\('flip'\)/);
});

test('the same card component serves all six Lexis decks', () => {
  for (const deck of ['words', 'pronouns', 'structures', 'tenses', 'phrases', 'sentences']) {
    assert.match(app, new RegExp(deck));
  }
  assert.match(html, /id="inner"/);
});
