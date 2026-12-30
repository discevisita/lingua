'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'lexis/js/app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'lexis/index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'lexis/css/app.css'), 'utf8');

test('Lexis startup does not reference the removed pronoun filter element', () => {
  assert.doesNotMatch(app, /pn\.style\.display/);
  assert.match(app, /function setup\(\)/);
});

test('Lexis card face state is controlled consistently on every device', () => {
  assert.match(app, /cardInner\.classList\.toggle\('flip',Boolean\(flipped\)\)/);
  assert.match(app, /cardFront\.style\.display=flipped\?'none':'flex'/);
  assert.match(app, /cardBack\.style\.display=flipped\?'flex':'none'/);
  assert.match(app, /iOS Safari may omit a synthetic click after touchend/);
  assert.match(app, /cardSurface\.addEventListener\('click'/);
  assert.match(css, /#inner\{transform:none!important;transform-style:flat!important\}/);
  assert.match(css, /#inner > \.face\.back\{transform:none!important\}/);
});

test('Lexis navigation controls are wired to the shared move function', () => {
  assert.match(app, /function move\(step\)/);
  assert.match(app, /\$\('next'\)\.addEventListener\('click',[\s\S]*?move\(1\)/);
  assert.match(app, /\$\('prev'\)\.addEventListener\('click',[\s\S]*?move\(-1\)/);
  assert.match(html, /id="next"/);
  assert.match(html, /id="prev"/);
});

test('Words deck exposes only the search field and never applies semantic filters', () => {
  assert.match(html, /id="wordSearchPanel"[^>]*aria-label="Kelime arama"/);
  assert.match(html, /id="cardSearch"/);
  assert.doesNotMatch(html, /semanticFilter|Kelime filtreleri|Alt grupları/);
  assert.doesNotMatch(app, /semanticFilter(Type|Groups|Clear|Toggle|Panel)/);
  assert.match(app, /const rows=base\.map\(\(c,i\)=>\(\{c,i\}\)\);/);
  assert.match(app, /frequencyRankByFront\.get\(norm\(a\.c\.front\)\)/);
});
