'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'css/desktop-adaptation.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'lexis/index.html'), 'utf8');

test('Lexis phrase workspace exposes all domain and subtopic cards on desktop', () => {
  const rule = css.slice(css.lastIndexOf('LEXIS phrase workspace:'));
  assert.match(rule, /html body\\.lexis-page > \\.module-shell > #phraseWorkspace \\{[\\s\\S]*?overflow-y:auto!important/s);
  assert.match(rule, /html body\\.lexis-page > \\.module-shell > #phraseWorkspace \\{[\\s\\S]*?min-height:0!important/s);
  assert.match(rule, /html body\\.lexis-page > \\.module-shell > #phraseWorkspace \\{[\\s\\S]*?max-height:100%!important/s);
  assert.match(html, /id="phraseWorkspace"/);
  assert.match(html, /id="phraseSubdomainGrid"/);
});
