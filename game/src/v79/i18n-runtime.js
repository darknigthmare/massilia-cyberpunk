/* SOMA v79 i18n (decision 28): French is the source language; English is a
 * dictionary applied at display time. The chosen language is one field of the
 * native save (state.flags.lang79). Dictionaries are registered by the
 * i18n-en-*.js modules: exact French string -> English, plus patterns for
 * strings with numbers or names. Text is translated where it is shown (notice
 * owner and DOM text nodes); no runtime string is rewritten, so French stays
 * byte-identical. Text painted in the 3D world (signs, posters) is city
 * signage and stays as painted. */
(function(root){
  'use strict';
  const LANGS=Object.freeze(['fr','en']);
  const exact={en:new Map()},patterns={en:[]};
  const SEP=/( · | — | \| |\n)/;
  function register(lang,dict,rules){
    if(!exact[lang])return 0;let n=0;
    for(const [k,v] of Object.entries(dict||{}))if(typeof v==='string'&&v&&k!==v){exact[lang].set(k,v);n++;}
    for(const r of rules||[]){if(!Array.isArray(r)||!['string','function'].includes(typeof r[1]))continue;
      try{patterns[lang].push([r[0] instanceof RegExp?r[0]:new RegExp(r[0]),r[1]]);n++;}catch{}}
    return n;
  }
  function one(lang,s){
    const hit=exact[lang].get(s);if(hit!==undefined)return hit;
    for(const [re,out] of patterns[lang])if(re.test(s))return s.replace(re,out);
    return null;
  }
  // Whole string first, then each segment of a « a · b — c » line; surrounding spaces are kept.
  function translate(text,lang){
    if(typeof text!=='string'||!text||lang==='fr'||!exact[lang])return text;
    const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(text),core=m[2];if(!core)return text;
    const whole=one(lang,core);if(whole!==null)return m[1]+whole+m[3];
    if(!SEP.test(core))return text;
    let changed=false;
    const out=core.split(SEP).map(part=>{const p=/^(\s*)([\s\S]*?)(\s*)$/.exec(part),h=p[2]?one(lang,p[2]):null;
      if(h===null)return part;changed=true;return p[1]+h+p[3];}).join('');
    return changed?m[1]+out+m[3]:text;
  }
  const S=()=>{try{return (0,eval)('state');}catch{return null;}};
  function lang(){const l=S()?.flags?.lang79;return LANGS.includes(l)?l:'fr';}
  const t=text=>translate(text,lang());

  // ---- display side (browser only) ----
  const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','CANVAS']);
  const source=new WeakMap(); // text node -> {fr, shown}
  let observer=null,button=null,applying=false;
  function paint(node,l){
    const cur=node.nodeValue,mem=source.get(node);
    const fr=mem&&mem.shown===cur?mem.fr:cur; // a runtime wrote new French text since the last pass
    const shown=translate(fr,l);source.set(node,{fr,shown});
    if(shown!==cur)node.nodeValue=shown;
  }
  function sweep(rootNode,l){
    if(!rootNode)return;
    if(rootNode.nodeType===3){if(!SKIP.has(rootNode.parentNode?.nodeName))paint(rootNode,l);return;}
    if(rootNode.nodeType!==1||SKIP.has(rootNode.nodeName))return;
    const w=root.document.createTreeWalker(rootNode,4,{acceptNode:n=>SKIP.has(n.parentNode?.nodeName)?2:1});
    for(let n=w.nextNode();n;n=w.nextNode())paint(n,l);
    for(const el of rootNode.querySelectorAll?.('[title],[placeholder],[aria-label]')||[])for(const a of ['title','placeholder','aria-label']){
      const v=el.getAttribute(a);if(!v)continue;const key='i18n79'+a.replace('-','');
      const fr=el.dataset[key+'Shown']===v?el.dataset[key]:v,shown=translate(fr,l);
      el.dataset[key]=fr;el.dataset[key+'Shown']=shown;if(shown!==v)el.setAttribute(a,shown);}
  }
  function apply(){
    const doc=root.document;if(!doc?.body)return;const l=lang();
    applying=true;try{sweep(doc.body,l);}finally{applying=false;}
    doc.documentElement.lang=l;
    if(button)button.textContent=l==='en'?'Language: English → Français':'Langue : français → English';
    if(l==='fr'){observer?.disconnect();observer=null;return;}
    if(observer)return;
    observer=new MutationObserver(list=>{if(applying)return;const cur=lang();applying=true;
      try{for(const m of list){if(m.type==='characterData')sweep(m.target,cur);else for(const n of m.addedNodes)sweep(n,cur);}}
      finally{applying=false;observer?.takeRecords();}});
    observer.observe(doc.body,{subtree:true,childList:true,characterData:true});
  }
  function setLang(l){
    const s=S();if(!s||!LANGS.includes(l))return false;
    if(!s.flags||typeof s.flags!=='object')s.flags={};
    if(l==='fr')delete s.flags.lang79;else s.flags.lang79=l;
    try{root.__SOMA_V37_SAVE__?.schedule?.();}catch{}
    apply();return true;
  }
  function install(){
    const doc=root.document;if(!doc)return false;
    const actions=doc.querySelector('#pause .actions');
    if(actions&&!button){button=doc.createElement('button');button.id='i18n79Toggle';button.type='button';button.dataset.v66Category='system';
      button.addEventListener('click',()=>setLang(lang()==='en'?'fr':'en'));actions.appendChild(button);}
    // A loaded or imported save brings its own language: re-apply when the state object changes.
    let seen=null,seenLang='fr';
    root.setInterval(()=>{const s=S(),l=lang();if(s!==seen||l!==seenLang){seen=s;seenLang=l;apply();}},500);
    apply();return true;
  }
  const API=Object.freeze({version:'0.79.0',LANGS,register,translate,t,lang,setLang,apply,
    status:()=>({lang:lang(),entries:exact.en.size,patterns:patterns.en.length,observing:!!observer})});
  root.__SOMA_I18N79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',install);else install();}
})(typeof window!=='undefined'?window:globalThis);
