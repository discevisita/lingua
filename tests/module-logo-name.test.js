"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
test("module names appear unboxed on the shared logo row",()=>{
 const css=read("css/theme.css");
 assert.match(css,/\.lingua-site-logo\{\s*position:relative!important/);
 assert.match(css,/\.lingua-site-logo \.lingua-module-name\{[\s\S]*?font-family:Arial,Helvetica,sans-serif;[\s\S]*?font-size:20px;[\s\S]*?font-weight:700;/);
 const labelRule=css.match(/\.lingua-site-logo \.lingua-module-name\{([^}]*)\}/);\n assert.ok(labelRule);\n assert.doesNotMatch(labelRule[1],/background|border|padding|border-radius/);
 for(const [file,name] of [["pathway/index.html","PATHWAY"],["lexis/index.html","LEXIS"],["context/index.html","CONTEXT"]]){
  const html=read(file);
  assert.match(html,new RegExp('<span class="lingua-module-name" aria-hidden="true">'+name+'</span>'));
  assert.match(html,/theme\.css\?v=53/);
 }
 assert.match(read("sw.js"),/lingua-platform-v280/);
});
