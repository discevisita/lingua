'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'lexis/index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'lexis/js/app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'css/desktop-adaptation.css'),'utf8');

test('sentence filters share one visible panel in the desktop center column',()=>{
  assert.match(html,/<section id="sentenceFilterPanel"[\s\S]*?id="sentenceSearch"[\s\S]*?id="sentenceTopicFilter"[\s\S]*?<\/section>/);
  assert.match(app,/sentenceTopicSelect\.size=window\.matchMedia[\s\S]*?\?6:1/);
  assert.match(app,/sentenceFilterPanel'\)\.style\.display=deck==='sentences'\?/);
  const block=css.slice(css.lastIndexOf('Rebuilt sentence filter window:'));
  assert.match(block,/@media \(min-width:1024px\)[\s\S]*?#sentenceFilterPanel[\s\S]*?grid-column:2!important/);
  assert.match(block,/#sentenceTopicFilter[\s\S]*?max-height:210px!important/);
});
