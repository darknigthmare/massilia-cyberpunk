/* SOMA v79 perf (decision 27). Measured first: a sampled allocation profile over
 * four real-city cell changes put the v0.53 provenance check (called by every
 * v0.55 collision test, scanning every feature of the cell record and building
 * one array per feature) among the largest sources of short-lived garbage.
 * This memoises the answer per record object. The answer is recomputed when
 * one of the cheap fields of the record changes (validation flag, synthetic
 * flags, receipt, feature list identity or length); a property edited in place
 * on one feature after validation is not re-read — no parent does that. */
(function(root){
  'use strict';
  const FLAGS=['v53Validated','testOnly','v53Synthetic','v52SurveyBackbone','v52Generated','v50Synthetic','v51Synthetic','synthetic'];
  const stats={hits:0,misses:0};
  function memoise(base){
    const memo=new WeakMap();
    const wrapped=function(r){
      if(!r||typeof r!=='object')return base(r);
      const fc=r.featureCollection,feats=fc?.features,m=memo.get(r);
      let sig=0;for(let i=0;i<FLAGS.length;i++)if(r[FLAGS[i]])sig|=1<<i;
      if(r.truth?.synthetic)sig|=256;if(fc?.properties?.synthetic)sig|=512;if(r.sourceReceipt?.synthetic)sig|=1024;
      if(m&&m.sig===sig&&m.feats===feats&&m.len===feats?.length&&m.receipt===r.sourceReceipt){stats.hits++;return m.value;}
      const value=base(r);stats.misses++;
      memo.set(r,{sig,feats,len:feats?.length,receipt:r.sourceReceipt,value});return value;
    };
    wrapped.perf79=true;return wrapped;
  }
  function install(){
    const G=root.__SOMA_V53_CORE__;
    if(!G||typeof G.isSourceDeclared!=='function'||G.isSourceDeclared.perf79||Object.isFrozen(G))return false;
    try{G.isSourceDeclared=memoise(G.isSourceDeclared);}catch{return false;}
    return G.isSourceDeclared.perf79===true;
  }
  const API=Object.freeze({version:'0.79.0',memoise,install,status:()=>({installed:!!root.__SOMA_V53_CORE__?.isSourceDeclared?.perf79,...stats})});
  root.__SOMA_PERF79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else install();
})(typeof window!=='undefined'?window:globalThis);
