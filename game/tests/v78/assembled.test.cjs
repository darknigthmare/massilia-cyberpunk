'use strict';
// A source fragment can parse alone and still invalidate the inherited class
// where it is inserted. Compile the actual inline programs without running them.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

test('assembled campaign scripts including the renderer and harbour menu parse',()=>{
  const html=fs.readFileSync(path.resolve(__dirname,'../../SOMA_MASSILIA_URBAIN_v0_78.html'),'utf8');
  let renderer=0,terminal=0,count=0;
  for (const [,attributes,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\btype=["']application\/(?:json|octet-stream)["']/i.test(attributes)) continue;
    const filename=attributes.match(/\bid=["']([^"']+)/)?.[1] || 'inline-'+count;
    new vm.Script(body,{filename});
    if (body.includes('this.sky78=this.createSky78()')) renderer++;
    if (filename==='soma-v78-terminal') terminal++;
    count++;
  }
  assert.equal(renderer,1);
  assert.equal(terminal,1);
});
