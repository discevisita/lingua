'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'lexis/index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'css/desktop-adaptation.css'),'utf8');
test('desktop Words deck has one sentence-sized bilingual search field only',()=>{
 assert.match(html,/id="cardSearch"[^>]*aria-label="İngilizce veya Türkçe kelime ara"[^>]*placeholder="İngilizce veya Türkçe kelime ara..."/);
 const block=css.slice(css.lastIndexOf('Words desktop: exact sentence-workspace dimensions'));
 assert.match(block,/grid-template-columns:minmax\(245px,\.72fr\) minmax\(320px,1\.1fr\) minmax\(390px,1fr\)/);
 assert.match(block,/height:52px!important/);
 assert.match(block,/height:52px!important[\s\S]*?grid-area:studyControls!important/);
 assert.match(block,/grid-area:studyControls!important/);
 assert.match(block,/"tabs studyControls nav"[\s\S]*?"tabs studyPicker card"/);
 assert.match(block,/ > #semanticFilter \{\s*display:none!important/);
});
