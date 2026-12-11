"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
test("module names appear unboxed on the shared logo row",()=>{
 const css=read("css/theme.css");
 assert.match(css,/--lingua-logo-gap:5\.33px/);
 assert.match(css,/--lingua-logo-gap-desktop:5\.33px/);
 assert.match(css,/--lingua-logo-gap-mobile:5\.33px/);
 assert.match(css,/\.lingua-site-logo\{[\s\S]*?position:relative!important/);
 const labelRule=css.match(/\.lingua-site-logo \.lingua-module-name\{([^}]*)\}/);
 assert.ok(labelRule);
 assert.match(labelRule[1],/font-family:Arial,Helvetica,sans-serif/);
 assert.match(labelRule[1],/font-size:13px/);
 assert.match(labelRule[1],/font-weight:700/);
 assert.doesNotMatch(labelRule[1],/background|border|padding|border-radius/);
 for(const [file,name] of [["pathway/index.html","PATHWAY"],["lexis/index.html","LEXIS"],["context/index.html","CONTEXT"]]){
  const html=read(file);
  assert.ok(html.includes('<span class="lingua-module-name" aria-hidden="true">'+name+'</span>'));
  assert.match(html,/theme\.css\?v=55/);
 }
 assert.match(read("sw.js"),/lingua-platform-v283/);
});
