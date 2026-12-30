'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const css=fs.readFileSync(require('node:path').resolve(__dirname,'../css/desktop-adaptation.css'),'utf8');
test('desktop sentence navigation is above card and answer buttons below',()=>{
 const block=css.slice(css.lastIndexOf('Sentence deck: topic list above'));
 assert.match(block,/"tabs sentenceFilters sentenceNav"/);
 assert.match(block,/"tabs picker sentenceCard"/);
 assert.match(block,/"stats progress sentenceActions"/);
 assert.match(block,/height:clamp\(330px,40vh,430px\)!important/);
 assert.match(block,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
});
