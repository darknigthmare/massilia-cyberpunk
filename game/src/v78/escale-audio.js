// Optional Web Audio mix. Created by an explicit gesture, never by opening
// a locality. In-game velocity drives the motor pitch and the rolling noise.
function createEscaleAudio(){
  const ctx=new AudioContext(),output=ctx.createGain();
  output.gain.value=.42;
  output.connect(ctx.destination);
  const channel=()=>{
    const gain=ctx.createGain();
    gain.gain.value=0;
    gain.connect(output);
    return gain;
  };
  const hum=channel(),wind=channel(),filter=ctx.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=280;filter.Q.value=.7;
  filter.connect(hum);
  const motor=ctx.createOscillator(),inverter=ctx.createOscillator();
  motor.type='triangle';inverter.type='sine';
  const trim=ctx.createGain();trim.gain.value=.18;
  motor.connect(filter);inverter.connect(trim).connect(hum);
  motor.start();inverter.start();
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const data=noise.getChannelData(0);
  let seed=2197;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed/2147483648-1;
  }
  const hiss=ctx.createBufferSource(),road=ctx.createBiquadFilter();
  hiss.buffer=noise;hiss.loop=true;
  road.type='bandpass';road.Q.value=.52;
  hiss.connect(road).connect(wind);hiss.start();
  function note(hz,end,volume,length,delay=0){
    const t=ctx.currentTime+delay,voice=ctx.createOscillator(),env=channel();
    voice.type='sine';voice.frequency.value=hz;
    voice.frequency.exponentialRampToValueAtTime(end,t+length);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume,t+.008);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    voice.connect(env);
    voice.start(t);voice.stop(t+length+.01);
    voice.onended=()=>{voice.disconnect();env.disconnect();};
  }
  const chime=phase=>{
    const notes=phase==='done'?[493.88,739.99,987.77,1174.66]:[493.88,739.99];
    notes.forEach((f,i)=>note(f,f,.19,.54,i*.094));
  };
  // Mix the nearest moving motor in listener space. Parked cars are silent.
  const motorGain=channel(),engine=ctx.createOscillator(),pan=ctx.createStereoPanner();
  engine.type='triangle';engine.connect(pan).connect(motorGain);engine.start();
  function street(s,cars,t){
    let nearby=null,range=58;
    for(const c of cars){
      if(c.parked||c.speed<.18)continue;
      const d=Math.hypot(s.x-c.x,s.z-c.z);
      if(d<range){nearby=c;range=d;}
    }
    const gain=nearby ? .15*(1-range/58)**2 : 0;
    motorGain.gain.setTargetAtTime(gain,t,.22);
    if(!nearby)return;
    const dx=nearby.x-s.x,dz=nearby.z-s.z;
    const side=(dz*Math.sin(s.heading)-dx*Math.cos(s.heading))/Math.max(1,range);
    pan.pan.setTargetAtTime(side,t,.1);
    engine.frequency.setTargetAtTime(47+nearby.speed*5.4,t,.12);
  }
  function signal(foot){
    if(foot){
      note(1046,1480,.13,.24);note(1397,1046,.09,.19,.12);
    }else{
      note(392,388,.32,.39);note(493.9,487,.26,.4);
      note(784,775,.11,.32);
    }
  }
  let stride=0,impact=-1,previous=0;
  // The local two-tone siren is active only during visual pursuit.
  // Use one continuous voice, without pending notes across pause or exit.
  const siren=ctx.createOscillator(),spatial=ctx.createStereoPanner(),level=channel();
  siren.type='triangle';siren.connect(spatial).connect(level);siren.start();
  function alert(s,patrol,t){
    const c=patrol?.unit,check=patrol?.state;
    if(!c||!check.visible||check.phase!=='request'){
      level.gain.setTargetAtTime(0,t,.045);
      return;
    }
    const range=Math.max(1,check.range);
    const side=((c.z-s.z)*Math.sin(s.heading)-(c.x-s.x)*Math.cos(s.heading))/range;
    spatial.pan.setTargetAtTime(Math.min(1,Math.max(-1,side)),t,.09);
    level.gain.setTargetAtTime(.17/(1+range/18),t,.08);
    siren.frequency.setTargetAtTime(s.time%1.12<.56?660:494,t,.026);
  }
  function tick(s,gas,cars=[],patrol){
    alert(s,patrol,ctx.currentTime);
    street(s,cars,ctx.currentTime);
    const t=ctx.currentTime,v=Math.abs(s.speed),foot=s.kind==='foot',bike=s.kind==='streetBike';
    const load=Math.max(0,gas*Math.sign(s.speed)),rpm=bike?48+6*v:36+5*v;
    motor.frequency.setTargetAtTime(rpm+load*9,t,.096);
    inverter.frequency.setTargetAtTime(rpm*(bike?3.005:2.012),t,.092);
    filter.frequency.setTargetAtTime(136+v*22+load*196,t,.08);
    hum.gain.setTargetAtTime(foot?0:.093+load*.065+.003*v,t,.06);
    road.frequency.setTargetAtTime((s.onRoad?260:460)+v*56,t,.12);
    wind.gain.setTargetAtTime(foot ? .009 : v*(s.onRoad ? .012 : .02),t,.07);
    if(foot&&s.travel>=stride&&v>.25){
      note(s.onRoad?160:120,50,.12,.17);
      stride=s.travel+.68+.095*v;
    }
    if(s.blocked&&previous>1.3&&t-impact>.5){
      note(102,34,Math.min(.5,previous*.07),.27);impact=t;
    }
    previous=v;
  }
  function radio(event){
    if(event==='warning'){
      note(830,622,.095,.13);note(830,622,.095,.13,.17);
    }else if(event==='link'){
      note(311,494,.12,.19);note(622,988,.08,.19,.09);
    }else if(event==='recorded'){
      note(740,740,.11,.15);note(988,988,.12,.28,.13);
    }else if(event==='interrupted')note(340,142,.085,.29);
    else if(event==='request'){
      note(660,740,.18,.4);note(494,440,.17,.48,.33);
    }else if(event==='red'){
      note(220,147,.14,.45);
    }else if(event==='green'){
      note(659,880,.084,.2);
    }else if(event==='cleared')note(493,740,.126,.42);
  }
  return {tick,chime,signal,radio,pause:value=>value?ctx.suspend():ctx.resume(),dispose:()=>ctx.close()};
}
