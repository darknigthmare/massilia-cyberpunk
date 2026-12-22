/* SOMA v79 — voix de synthèse, facultative et locale. Ce ne sont pas des voix enregistrées : le jeu fait lire ses dialogues par une
 * voix déjà installée sur l'ordinateur. Seules les voix marquées « locales » par le navigateur sont prises : aucun texte n'est envoyé
 * ailleurs. Désactivée au départ. Le texte affiché reste la référence. État : `state.flags.voice79`. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr}=X,FLAG='voice79';
  const T={label:tr('Voix des dialogues','Dialogue voices'),off:tr('Aucune','None'),on:tr('Synthèse de cet ordinateur','This computer’s synthesis'),none:tr('Aucune voix locale installée','No local voice installed')};
  const normalize=r=>({v:1,on:!!(r&&r.v===1&&r.on===true)});
  const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return h;};
  const pick=(list,lang)=>(list||[]).filter(v=>v&&v.localService===true&&String(v.lang).toLowerCase().startsWith(lang)).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  /* Une personne garde toujours la même voix : son nom décide de la voix, de la hauteur et du débit. */
  function cast(who,voices){if(!voices.length)return null;const h=hash(who);return {voice:voices[h%voices.length],pitch:.82+(h>>>8)%37/100,rate:.94+(h>>>16)%15/100};}
  /* Ce qui se dit : ni symboles, ni mentions de cadre (fiction, lieu réel), ni lignes de chiffres. */
  const NOTE=/^(Lieu fictif|Fiction|Fictional|Made-up|Données|Data :)/i;
  const spoken=lines=>lines.map(l=>String(l).replace(/[›»«·•—–|/\\*#_<>{}[\]]+/g,', ').replace(/(\s*,\s*)+/g,', ').replace(/^[,\s]+|[,\s]+$/g,'')).filter(l=>/\p{L}{2}/u.test(l)&&!NOTE.test(l)).slice(0,8).map(l=>l.slice(0,420));
  const API={version:'0.79.0',FLAG,T,normalize,pick,cast,spoken};root.__SOMA_VOICE79__=API;if(node){module.exports=API;return;}

  const synth=()=>root.speechSynthesis,store=X.store(FLAG,normalize),R={said:0,last:null};let timer=0;
  const lang=()=>root.__SOMA_I18N79__?.status?.().lang==='en'?'en':'fr',voices=()=>synth()?pick(synth().getVoices(),lang()):[];
  const volume=()=>{const v=Number(X.S()?.settings?.volume);return Number.isFinite(v)?Math.max(0,Math.min(1,v)):.6;};
  function stop(){clearTimeout(timer);const s=synth();if(s&&(s.speaking||s.pending))s.cancel();}
  function read(){const box=document.getElementById('dialogue');if(!synth()||!store.get().on||!volume()||!box?.classList.contains('open'))return;const who=document.getElementById('dialogueMeta')?.textContent||document.getElementById('dialogueTitle')?.textContent||'',c=cast(who,voices());if(!c)return;
    for(const t of spoken([...document.querySelectorAll('#dialogueBody p')].map(p=>p.textContent))){const u=new SpeechSynthesisUtterance(t);Object.assign(u,{voice:c.voice,lang:c.voice.lang,pitch:c.pitch,rate:c.rate,volume:volume()});synth().speak(u);R.said++;R.last={who,voice:c.voice.name,text:t};}}
  /* Le texte apparaît d'abord, traduit s'il le faut ; la voix suit. */
  X.every(()=>{X.wrap('renderDialogueFrame',base=>function(...a){stop();const o=base.apply(this,a);timer=setTimeout(()=>{try{read();}catch(e){X.err(e);}},450);return o;});X.wrap('closeModals',base=>function(...a){stop();return base.apply(this,a);});
    if(synth()?.speaking&&!document.getElementById('dialogue')?.classList.contains('open'))stop();menu();});
  function set(on){store.set({v:1,on:!!on});if(!on)stop();X.persist();}
  function menu(){const acts=document.querySelector('#pause .actions');if(!acts)return;let el=document.getElementById('voice79-mode');if(!el){el=document.createElement('label');el.id='voice79-mode';el.style.cssText='display:flex;gap:8px;align-items:center';el.innerHTML=`<span>${T.label}</span><select><option value="0">${T.off}</option><option value="1">${T.on}</option></select>`;el.querySelector('select').onchange=e=>set(e.target.value==='1');acts.appendChild(el);}
    const q=el.querySelector('select'),o=q.options[1],n=voices().length;o.disabled=!n;const t=String(n?T.on:T.none);if(o.textContent!==t)o.textContent=t;const v=store.get().on&&n?'1':'0';if(document.activeElement!==q&&q.value!==v)q.value=v;}
  root.addEventListener('pagehide',stop);
  Object.assign(API,{set,stop,read,status:()=>({on:store.get().on,voices:voices().map(v=>v.name),said:R.said,last:R.last})});
})(typeof window!=='undefined'?window:globalThis);
