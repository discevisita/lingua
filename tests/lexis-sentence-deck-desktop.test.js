'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'lexis/js/app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'lexis/index.html'), 'utf8');
const desktop = fs.readFileSync(path.join(root, 'css/desktop-adaptation.css'), 'utf8');
const data = fs.readFileSync(path.join(root, 'shared/data/language-data.js'), 'utf8');

test('sentence deck excludes the six single-word records on desktop only', () => {
  const start = data.indexOf('"sentences":[');
  const end = data.indexOf('],"verbs":', start);
  assert.ok(start >= 0 && end > start);
  const sentences = JSON.parse(data.slice(start + 12, end + 1));
  const singleWords = sentences.filter(card => !/\s/.test(String(card.front || '').trim()));
  assert.equal(singleWords.length, 6);
  assert.ok(app.includes("!window.matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)').matches||/\\s/.test"));
});

test('desktop sentence cards speak only from the front and show Turkish only on the back', () => {
  assert.match(app,/isDesktopSentence=isSentence&&isDesktopStudy/);
  assert.match(app,/let backMeaning=isDesktopSentence\?\(c\.translation\|\|c\.meaning\|\|\x27\x27\)/);
  assert.ok(app.includes("const exampleText=isDesktopSentence?'':"));
  assert.ok(app.includes("const translationText=isDesktopSentence?'':"));
  assert.ok(app.includes("$('exampleAudio').style.display=isDesktopSentence?'none'"));
  assert.match(html, /id="audio"/);
});

test('sentence topic filter follows sentence search in the desktop center column only', () => {
  assert.ok(html.indexOf('id="sentenceSearch"') < html.indexOf('id="sentenceTopicFilter"'));
  const rule = desktop.slice(desktop.lastIndexOf('LEXIS sentence deck desktop layout:'));
  assert.match(rule, /@media \(min-width:1024px\)[\s\S]*?#sentenceTopicFilter[\s\S]*?grid-column:2!important/);
});
