/* SOMA v79 audio: synthesised cues (decision 24). No audio file: every cue is a
 * few oscillator notes on one lazily created AudioContext. The native notice
 * owner is wrapped once; the cue is chosen from the notice text (French or
 * English). Nothing is stored; state.settings.volume of the native save is the
 * only volume. A cue expresses a notice that really happened and changes no
 * gameplay value. */
(function(root){
  'use strict';
  // name -> notes [frequency Hz, length s, delay s, wave]
  const CUES=Object.freeze({
    ok:[[523,.09,0,'triangle'],[659,.09,.08,'triangle'],[784,.16,.16,'triangle']],
    coin:[[988,.06,0,'square'],[1319,.14,.06,'square']],
    deny:[[196,.12,0,'sawtooth'],[147,.18,.1,'sawtooth']],
    fail:[[330,.14,0,'sawtooth'],[262,.14,.13,'sawtooth'],[196,.26,.26,'sawtooth']],
    alert:[[880,.08,0,'square'],[880,.08,.16,'square'],[880,.08,.32,'square']],
    banner:[[294,.22,0,'sine'],[440,.3,.14,'sine']],
    engine:[[110,.2,0,'sawtooth'],[165,.24,.12,'sawtooth']],
    bond:[[392,.14,0,'sine'],[494,.14,.12,'sine'],[587,.28,.24,'sine']],
    event:[[220,.3,0,'triangle'],[277,.3,.18,'triangle'],[330,.4,.36,'triangle']],
  });
  // First match wins. Notices that already play their own tone are silenced here.
  const RULES=Object.freeze([
    [null,/^(CONTRE-PUB|COUNTER-AD)/i],
    ['deny',/refus|interdit|impossible|insuffisant|verrouill|indisponible|trop loin|denied|refused|forbidden|cannot|not enough|locked|unavailable/i],
    ['fail',/échec|échou|perdu|failed|failure|lost/i],
    ['alert',/alerte|danger|hostile|menace|intrusion|warning|alert|threat/i],
    ['coin',/[+−-]\s?\d+\s?(cr\b|crédits|credits|₡)|récompense|reward|\bpayée?\b|\bpaid\b|achet|bought|purchased/i],
    ['ok',/terminée?|réussie?|accomplie?|débloquée?|obtenue?|fabriquée?|complete|success|unlocked|obtained|crafted/i],
    ['bond',/confiance|loyauté|amitié|respect|compagn|romance|trust|loyalty|friendship|companion/i],
    ['engine',/véhicule|vehicle|tram|taxi|recharge|batterie|battery|garage/i],
    ['event',/mistral|canicule|orage|grève|marée|panne|fête|festival|heatwave|storm|strike|blackout/i],
    ['banner',/secteur|sector|quartier|district|bienvenue|welcome/i],
  ]);
  function classify(text){
    const t=typeof text==='string'?text:'';if(!t)return null;
    for(const [cue,re] of RULES)if(re.test(t))return cue;
    return null;
  }
  const MIN_GAP=.12;let ctx=null,lastAt=-1,played=0,lastCue=null;
  function volume(){try{const v=Number((0,eval)('state')?.settings?.volume);return v>0?Math.min(1,v):0;}catch{return 0;}}
  // `now` in seconds; returns true when the cue was scheduled.
  function cue(name,now){
    const notes=CUES[name],vol=volume();if(!notes||!(vol>0))return false;
    try{
      const Ctx=root.AudioContext||root.webkitAudioContext;if(!Ctx)return false;ctx??=new Ctx();
      const t0=ctx.currentTime,at=typeof now==='number'?now:t0;
      if(lastAt>=0&&at-lastAt<MIN_GAP)return false;lastAt=at;
      for(const [f,len,delay,wave] of notes){
        const o=ctx.createOscillator(),gn=ctx.createGain(),t=t0+delay;
        o.type=wave;o.frequency.setValueAtTime(f,t);
        gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(.035*vol,t+.012);gn.gain.exponentialRampToValueAtTime(.0001,t+len);
        o.connect(gn).connect(ctx.destination);o.start(t);o.stop(t+len+.03);
      }
      played++;lastCue=name;return true;
    }catch{return false;}
  }
  function install(){
    const base=root.announce;if(typeof base!=='function'||base.audio79)return false;
    const wrapped=function(text){const out=base.apply(this,arguments);try{const c=classify(text);if(c)cue(c);}catch{}return out;};
    wrapped.audio79=true;for(const k of Object.keys(base))wrapped[k]=base[k];
    root.announce=wrapped;return true;
  }
  const API=Object.freeze({version:'0.79.0',CUES,classify,cue,install,status:()=>({installed:!!root.announce?.audio79,played,lastCue,volume:volume()})});
  root.__SOMA_AUDIO79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else install();
})(typeof window!=='undefined'?window:globalThis);
