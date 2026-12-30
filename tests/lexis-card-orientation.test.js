'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'lexis/css/app.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'lexis/index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'lexis/js/app.js'), 'utf8');

test('Lexis card faces do not depend on mirrored 3D transforms', () => {
  assert.match(css, /#inner\{transform:none!important;transform-style:flat!important\}/);
  assert.match(css, /#inner > \.face\{[\s\S]*?transform:none!important;[\s\S]*?backface-visibility:visible!important;/);
  assert.match(css, /#inner > \.face\.back\{transform:none!important\}/);
  assert.match(html, /class="face back"/);
});

test('Lexis card controller explicitly switches between front and back faces', () => {
  assert.match(app, /cardInner\.classList\.toggle\('flip',Boolean\(flipped\)\)/);
  assert.match(app, /cardFront\.style\.display=flipped\?'none':'flex'/);
  assert.match(app, /cardBack\.style\.display=flipped\?'flex':'none'/);
});
