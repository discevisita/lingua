'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.resolve(__dirname,'../css/desktop-adaptation.css'),'utf8');
test('desktop sentence deck keeps topic filter and picker center with card on right',()=>{
 const block=css.slice(css.lastIndexOf('Sentence deck: topic list above'));
 assert.match(block,/grid-template-columns:minmax\(245px,\.72fr\) minmax\(320px,1\.1fr\) minmax\(390px,1fr\)/);
 assert.match(block,/"tabs sentenceFilters sentenceCard"/);
 assert.match(block,/"stats picker sentenceCard"/);
 assert.match(block,/grid-area:picker!important/);
 assert.match(block,/grid-area:sentenceCard!important/);
});
