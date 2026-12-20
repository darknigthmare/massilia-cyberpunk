// Two different volunteers, a short uninterrupted local recording and a
// physical hand-off at B. Nothing is written until delivery succeeds.
function createEscaleVoices(world,drive,way){
  const names=['Lila','Naël','Ange','Mina','Nour','Manon','Milo','Inès','Sacha','Lou','Eli','Nino','Iris','Sam'];
  const tapes=[
    ['La clinique a coupé mon oreille gauche. Je leur dois trois mois de son.',
      'On répare les implants au sous-sol. Apporte des piles, on a le reste.'],
    ['Les ascenseurs lisent nos dettes. Mon père dort au rez-de-chaussée.',
      'J’ai remis une manivelle dans la cage. Maintenant tout le monde monte.'],
    ['Ce matin, ils ont vendu le dernier carré d’ombre de la rue.',
      'Les voisins ont tendu des draps entre les toits. On mange dessous à midi.'],
    ['Au port, une machine parle avec la voix de mon frère disparu.',
      'On a gardé les bandes des dockers. Passe-les à l’antenne cette nuit.'],
    ['La borne d’eau veut mon empreinte. Je n’ai plus mes mains d’origine.',
      'Le vieux lavoir fonctionne encore. Cherche la mosaïque bleue.'],
    ['Ils ont effacé les noms des locataires. La tour est censée être vide.',
      'À vingt-deux heures on allume toutes les fenêtres. Filme ça.'],
    ['Nos prothèses de chantier se bloquent dès que la sirène retentit.',
      'Les mécanos ont trouvé la panne. La minuterie est dans le contrat.'],
    ['Chaque nuit on brouille les radios du quartier avec de la publicité.',
      'On émet entre deux annonces. Trois notes et tu sauras que c’est nous.']
  ];
  const people=drive.people.filter(p=>p.role==='walker');
  const heard=new Set(),duration=1.6;
  const state={count:0,ratio:0,phase:'idle',alias:'',range:null,available:false,line:''};
  let focus=null,recording=null,elapsed=0;
  function visible(s,p){
    return !world.swept(s.x,s.z,p.x,p.z,.08)&&!drive.carBetween(s.x,s.z,p.x,p.z,.05);
  }
  function stop(){
    if(recording)recording.speaking=false;
    recording=null;elapsed=state.ratio=0;
  }
  function select(p,range=null){
    focus=p;
    state.alias=p?names[(people.indexOf(p)+(way>>>0))%names.length]:'';
    state.range=range;
    state.available=!!p&&range<=8&&Math.abs(drive.state.speed)<=.12;
  }
  function sense(job,patrol){
    const s=drive.state;
    select(null);
    if(job.phase!=='active'||patrol.phase!=='idle'||!s.valid||state.count===2)return;
    let nearest=18;
    for(const p of people){
      if(heard.has(p.id)||recording&&p!==recording)continue;
      const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz);
      if(d>nearest||d>8&&dx*Math.sin(s.heading)+dz*Math.cos(s.heading)<.15*d)continue;
      if(!visible(s,p))continue;
      nearest=d;
      select(p,d);
    }
  }
  function begin(job,patrol){
    if(recording)return false;
    sense(job,patrol);
    if(!state.available)return false;
    recording=focus;recording.speaking=true;
    state.phase='recording';
    return true;
  }
  function step(dt,job,patrol){
    if(!(dt>0)||!Number.isFinite(dt))return;
    sense(job,patrol);
    if(!recording)return;
    if(!state.available||focus!==recording){
      stop();state.phase='idle';return 'interrupted';
    }
    elapsed+=Math.min(.1,dt);
    state.ratio=Math.min(1,elapsed/duration);
    if(elapsed<duration-1e-8)return;
    heard.add(recording.id);
    state.line=state.alias+'　« '+tapes[(way>>>0)%tapes.length][state.count]+' »';
    state.count=heard.size;
    stop();select(null);
    state.phase=state.count===2?'sealed':'idle';
    return 'recorded';
  }
  function deliver(job){
    if(job.phase!=='done'||state.phase==='delivered')return false;
    stop();select(null);
    const complete=state.phase==='sealed';
    state.phase=complete?'delivered':'closed';
    return complete;
  }
  function pin(){
    return focus?{x:focus.x,y:focus.y+2.06,z:focus.z}:null;
  }
  return {state,step,begin,deliver,pin};
}
