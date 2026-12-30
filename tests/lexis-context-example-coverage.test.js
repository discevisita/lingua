'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('Lexis Context-derived word cards all have a reviewed example and Turkish translation', () => {
  const window = {};
  vm.runInNewContext(read('shared/data/language-data.js'), { window }, { timeout: 15000 });
  vm.runInNewContext(read('shared/data/lexis-context-examples.js'), { window }, { timeout: 5000 });
  const required = [
    'somehow', 'muttered', 'claimed', 'grinning', 'smelled', 'amazing',
    'planned', 'pouring', 'agreed', 'minded', 'improved', 'reconnect',
    'bland', 'autocorrected', 'froze'
  ];
  const cards = new Map((window.CONTEXT_VOCABULARY || []).map(card => [
    String(card.front || '').trim().toLowerCase(), card
  ]));
  for (const front of required) {
    const card = cards.get(front);
    assert.ok(card, 'missing Context vocabulary card: ' + front);
    const example = window.LEXIS_CONTEXT_EXAMPLES[front];
    assert.ok(example?.example?.trim(), front + ' needs a natural English example');
    assert.ok(example?.translation?.trim(), front + ' needs an accurate Turkish translation');
  }
});
