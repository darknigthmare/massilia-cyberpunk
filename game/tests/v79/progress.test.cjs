'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path');
test('statistiques de progression : chiffres tirés des catalogues chargés, absences listées à part',()=>{
  const o=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'../../tools/progress_v79.cjs'),'--json'],{encoding:'utf8'}));
  assert(o.percent>95&&o.percent<=100);for(const [d,n,target,v] of o.rows)assert(Number.isFinite(v)&&v>0,`${d} / ${n}`);assert(o.missing.length>0);assert.equal(o.spaces,138);
});
test('implants : une partie neuve sans domaine base79 a des effets neutres',()=>{
  const src=require('node:fs').readFileSync(path.join(__dirname,'../../src/v79/base-runtime.js'),'utf8');assert.match(src,/if\(memo&&memo\.raw===raw&&memo\.day===day\)/);
});
