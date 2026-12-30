'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

class ElementMock {
  constructor(id = '') {
    this.id = id;
    this.style = { display: '', setProperty() {} };
    this.dataset = {};
    this.value = '';
    this.textContent = '';
    this.innerHTML = '';
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.className = '';
    this.type = '';
    this.disabled = false;
    this.scrollHeight = 0;
    this.clientHeight = 120;
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      toggle: (name, force) => {
        const enabled = force === undefined ? !classes.has(name) : Boolean(force);
        if (enabled) classes.add(name); else classes.delete(name);
        return enabled;
      },
      contains: name => classes.has(name)
    };
  }
  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }
  dispatch(type, event = {}) {
    for (const callback of this.listeners[type] || []) callback(event);
  }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] || null; }
  querySelector() { return new ElementMock(); }
  closest() { return null; }
  focus() {}
  scrollIntoView() {}
}

function bootLexis() {
  const html = read('lexis/index.html');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const elements = Object.fromEntries(ids.map(id => [id, new ElementMock(id)]));
  const document = {
    readyState: 'complete',
    body: new ElementMock('body'),
    getElementById: id => elements[id] || null,
    createElement: tag => new ElementMock(tag),
    querySelectorAll: () => [],
    addEventListener() {}
  };
  const memory = new Map();
  const localStorage = {
    getItem: key => memory.has(key) ? memory.get(key) : null,
    setItem: (key, value) => memory.set(key, String(value))
  };
  const window = {
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    speechSynthesis: { cancel() {}, speak() {} }
  };
  window.window = window;
  const navigator = { serviceWorker: { register: () => Promise.resolve() } };
  const context = vm.createContext({
    window, document, navigator, localStorage, console,
    Date, Set, Map, Object, Array, String, Number, Math, RegExp, JSON
  });
  const scripts = [
    'shared/data/language-data.js',
    'shared/data/english-club-tv-vocabulary.js',
    'shared/data/lexis-filter-taxonomy.js',
    'shared/data/lexis-filter-metadata.js',
    'shared/data/lexis-stage2-metadata.js',
    'shared/data/lexis-stage2-content.js',
    'shared/data/lexis-pos-audit.js',
    'shared/data/lexis-context-examples.js',
    'shared/core/learning-store.js',
    'shared/core/american-speech.js',
    'shared/core/teaching-method.js',
    'lexis/js/app.js'
  ];
  for (const file of scripts) vm.runInContext(read(file), context, { filename: file, timeout: 15000 });
  return { window, document, elements };
}

test('Lexis boots with the real data files and renders the frequency-ranked word deck', () => {
  const { elements } = bootLexis();
  assert.ok(Number(elements.counter.textContent.split('/')[1].replace(/\D/g, '')) > 2000,
    'the complete merged word deck should be populated');
  assert.ok(elements.front.textContent, 'the first word card must not be blank');
  assert.doesNotMatch(elements.front.textContent, /Aramada kart bulunamadı/);
  assert.equal(elements.picker.style.display, 'none', 'the empty card picker must not appear on the Words tab');
  assert.match(elements.note.textContent, /Kelimeler ve fiiller/);
});

test('Lexis search and previous/next navigation work after first render', () => {
  const { elements } = bootLexis();
  elements.cardSearch.value = 'accept';
  elements.cardSearch.dispatch('input');
  assert.equal(elements.front.textContent, 'accept');
  assert.match(elements.counter.textContent, /^1 \/ 1$/);

  elements.cardSearch.value = '';
  elements.cardSearch.dispatch('input');
  const first = elements.front.textContent;
  elements.next.dispatch('click', { preventDefault() {}, stopPropagation() {} });
  assert.notEqual(elements.front.textContent, first);
  elements.prev.dispatch('click', { preventDefault() {}, stopPropagation() {} });
  assert.equal(elements.front.textContent, first);
});
