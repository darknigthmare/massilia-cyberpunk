/* SOMA v79 — rue réelle : rez-de-chaussée et mobilier posés d'après les points OpenStreetMap déjà livrés.
 * Source : position, métier, étage, terrasse déclarée, bancs, corbeilles, arceaux, bornes, fontaines.
 * Interprété : la façade qui porte le commerce (mur extérieur le plus proche, côté rue), sa largeur, son dessin et ses couleurs,
 * les portes d'immeuble, le modèle du mobilier. Les enseignes disent le métier, jamais le nom d'un commerce réel.
 * Visuel seulement : ni collision, ni visée, ni sauvegarde. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,{hypot,abs,min,max,floor}=Math;
  /* métier → [enseigne, famille de couleur, options] ; s : store banne, v : grande vitrine, c : croix de pharmacie, r : rideau baissé */
  const K={bakery:['BOULANGERIE',0,'s'],pastry:['PATISSERIE',4,'s'],confectionery:['CONFISERIE',4,'s'],butcher:['BOUCHERIE',1,'s'],greengrocer:['PRIMEUR',2,'s'],convenience:['EPICERIE',2,'s'],supermarket:['ALIMENTATION',2,'v'],deli:['TRAITEUR',0,'s'],cheese:['FROMAGERIE',0,'s'],seafood:['POISSONNERIE',3,'s'],alcohol:['CAVE',1,''],wine:['CAVE A VIN',1,''],tea:['THES',2,''],coffee:['TORREFACTION',0,''],
    clothes:['MODE',5,'v'],shoes:['CHAUSSURES',5,'v'],fashion_accessories:['ACCESSOIRES',4,'v'],jewelry:['BIJOUTERIE',6,''],fabric:['TISSUS',4,''],second_hand:['FRIPERIE',4,''],boutique:['BOUTIQUE',5,'v'],hairdresser:['COIFFURE',5,''],beauty:['INSTITUT',4,''],cosmetics:['PARFUMERIE',4,'v'],tattoo:['TATOUAGE',6,''],optician:['OPTIQUE',3,'v'],books:['LIBRAIRIE',2,'s'],newsagent:['PRESSE',3,'s'],gift:['CADEAUX',4,''],toys:['JOUETS',1,'v'],music:['MUSIQUE',6,''],florist:['FLEURS',2,'s'],antiques:['ANTIQUITES',0,''],furniture:['MEUBLES',0,'v'],interior_decoration:['DECORATION',5,'v'],electronics:['ELECTRONIQUE',3,'v'],mobile_phone:['TELEPHONIE',3,'v'],computer:['INFORMATIQUE',3,'v'],bicycle:['CYCLES',2,''],sports:['SPORT',3,'v'],car_repair:['GARAGE',6,'r'],laundry:['LAVERIE',3,'v'],dry_cleaning:['PRESSING',3,''],tobacco:['TABAC',1,''],travel_agency:['VOYAGES',3,''],copyshop:['REPROGRAPHIE',3,''],hardware:['DROGUERIE',0,'s'],doityourself:['QUINCAILLERIE',0,''],variety_store:['BAZAR',1,'s'],vacant:['',7,'r'],
    restaurant:['RESTAURANT',1,'s'],cafe:['CAFE',0,'s'],bar:['BAR',6,'s'],pub:['BRASSERIE',2,'s'],fast_food:['SUR LE POUCE',1,''],ice_cream:['GLACIER',4,'s'],pharmacy:['PHARMACIE',2,'c'],bank:['BANQUE',3,'v'],post_office:['POSTE',0,'v'],nightclub:['CLUB',6,''],cinema:['CINEMA',6,'v'],theatre:['THEATRE',1,''],library:['BIBLIOTHEQUE',5,'v'],doctors:['CABINET MEDICAL',5,''],dentist:['DENTISTE',5,''],clinic:['CLINIQUE',5,''],veterinary:['VETERINAIRE',2,''],driving_school:['AUTO-ECOLE',3,''],internet_cafe:['CYBERCAFE',6,''],studio:['STUDIO',6,''],arts_centre:['GALERIE',5,'v'],gallery:['GALERIE',5,'v'],hotel:['HOTEL',6,'v'],hostel:['AUBERGE',0,'v'],museum:['MUSEE',5,'v'],
    estate_agent:['IMMOBILIER',3,''],insurance:['ASSURANCES',3,''],employment_agency:['EMPLOI',3,''],lawyer:['AVOCAT',5,''],notary:['NOTAIRE',6,''],architect:['ARCHITECTE',5,''],tailor:['RETOUCHES',4,''],shoemaker:['CORDONNERIE',0,''],handicraft:['ARTISANAT',0,''],laboratory:['LABORATOIRE',5,''],physiotherapist:['KINE',5,'']};
  /* [coffre, panneau, lettres] — bois peint des vieilles rues ; la famille 6 est au néon. */
  const HUE=[[[.42,.27,.17],[.30,.18,.11],[.95,.84,.58]],[[.44,.14,.12],[.33,.09,.09],[.96,.88,.70]],[[.16,.32,.24],[.10,.23,.17],[.93,.90,.72]],[[.15,.29,.42],[.09,.19,.31],[.93,.94,.92]],[[.62,.46,.44],[.46,.27,.32],[.97,.92,.84]],[[.76,.73,.66],[.64,.60,.53],[.14,.15,.17]],[[.16,.16,.19],[.08,.09,.12],null],[[.40,.41,.41],[.31,.32,.32],[.8,.8,.8]]];
  const NEON=[[.35,1.85,1.75],[1.9,.45,1.35],[1.9,1.15,.3]];
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h=Math.imul(h^h>>>15,2246822519);return (h^h>>>13)>>>0;};
  const trade=p=>{for(const k of ['shop','amenity','tourism','craft','office','healthcare']){const v=p?.[k];if(!v)continue;if(K[v])return v;if(k==='shop')return v==='yes'?'boutique':v==='car'||v==='motorcycle'?'car_repair':'boutique';}return null;};
  const street=p=>{const l=String(p.level??'').trim();return !l||l.split(/[;,]/).some(v=>Number(v)===0);};
  /* Géométrie Lambert-93 préparée avec la source : emprises déjà découpées par cellule, tracés métriques. */
  const metric=f=>f.properties?.['soma:metricGeometry']||null,shapes=f=>(f.properties?.['soma:mesh53']||[]).map(m=>m.ringsL93).filter(r=>r?.[0]?.length>3);
  const inside=(x,y,r)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])k=!k;}return k;};
  const off=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return hypot(x-a[0]-dx*t,y-a[1]-dy*t);};
  const CAR=/^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|busway)/;
  const FRONT=/^(primary|secondary|tertiary|residential|unclassified|living_street|pedestrian|footway|steps|service|path|trunk$)/;

  /* Façades libres d'une cellule, en coordonnées Lambert-93 : murs alignés réunis, mitoyens et bords de cellule écartés. */
  function facades(features,bounds){
    const S=20,cells=new Map(),polys=[],lines=[],near=new Map(),key=(x,y)=>floor(x/S)+'/'+floor(y/S);
    const put=(M,b,v,pad=0)=>{for(let i=floor((b[0]-pad)/S);i<=floor((b[2]+pad)/S);i++)for(let j=floor((b[1]-pad)/S);j<=floor((b[3]+pad)/S);j++){const k=i+'/'+j;let l=M.get(k);if(!l)M.set(k,l=[]);l.push(v);}};
    const box=r=>r.reduce((b,q)=>[min(b[0],q[0]),min(b[1],q[1]),max(b[2],q[0]),max(b[3],q[1])],[1e9,1e9,-1e9,-1e9]);
    for(const f of features){const p=f.properties||{},l=p['soma:layer'];
      if(l==='buildings'&&p.building!=='roof'&&!/^(underground|overground)$/.test(p.location||'')&&!(Number(p.min_height)>0)&&!(Number(p['building:min_level'])>0)){const id=p.canonical_id||f.id;for(const g of shapes(f)){const q={id,g,outer:g[0]};polys.push(q);put(cells,box(g[0]),q,1);}}
      else if(l==='roads'&&FRONT.test(p.highway||'')){const m=metric(f);for(const c of m?.type==='LineString'?[m.coordinates]:m?.type==='MultiLineString'?m.coordinates:m?.type==='Polygon'?m.coordinates:[])for(let i=1;i<c.length;i++){const s={a:c[i-1],b:c[i],car:CAR.test(p.highway),foot:/^(footway|path|steps|service)$/.test(p.highway),w:Number(p.width)||({primary:9.5,secondary:8,tertiary:7,residential:5.7,service:4.2}[p.highway]||4.5)};lines.push(s);put(near,box([s.a,s.b]),s,18);}}}
    const edge=q=>abs(q[0]-bounds[0])<.05||abs(q[0]-bounds[2])<.05||abs(q[1]-bounds[1])<.05||abs(q[1]-bounds[3])<.05,out=[];
    for(const q of polys){const r=q.outer.slice(0,-1),n=r.length;if(n<3)continue;let area=0;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n];area+=(a[0]-r[0][0])*(b[1]-r[0][1])-(b[0]-r[0][0])*(a[1]-r[0][1]);}const turn=area>0?1:-1;area=abs(area)/2;if(area<14)continue;
      const dir=i=>{const a=r[i%n],b=r[(i+1)%n],l=hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];},same=(i,j)=>{const a=dir(i),b=dir(j);return a[0]*b[0]+a[1]*b[1]>.9985;};
      let s=0;while(s<n&&same(s+n-1,s))s++;for(let i=0;i<n;){let j=i;while(j+1<n&&same(s+j,s+j+1))j++;const a=r[(s+i)%n],b=r[(s+j+1)%n];i=j+1;const l=hypot(b[0]-a[0],b[1]-a[1]);if(l<1.7||edge(a)&&edge(b))continue;
        const t=[(b[0]-a[0])/l,(b[1]-a[1])/l],o=[t[1]*turn,-t[0]*turn],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        // portions libres : trois sondages, un mur mitoyen n'est pas une façade
        if([.2,.5,.8].filter(k=>{const x=a[0]+t[0]*l*k+o[0]*.7,y=a[1]+t[1]*l*k+o[1]*.7;return (cells.get(key(x,y))||[]).some(c=>c!==q&&inside(x,y,c.outer)&&!c.g.slice(1).some(h=>inside(x,y,h)));}).length>1)continue;
        let road=99,car=99;for(const w of near.get(key(...m))||[]){const d=off(m[0]+o[0],m[1]+o[1],w.a,w.b),facing=((w.a[0]+w.b[0])/2-m[0])*o[0]+((w.a[1]+w.b[1])/2-m[1])*o[1];if(facing<-2&&d>4)continue;road=min(road,d+(w.foot?3:0));if(w.car)car=min(car,d-w.w/2);}
        out.push({id:q.id,a,b,t,o,l,road,car,area,used:[]});}}
    return {out,near,key,S};
  }
  const free=(w,u,s)=>w.used.every(([a,b])=>u+s/2<=a||u-s/2>=b);
  function room(w,u,want,least){for(let s=min(want,w.l-.3);s>=least;s-=.4)for(let d=0;d<=max(3,s);d+=.5)for(const k of [1,-1]){const c=max(s/2+.15,min(w.l-s/2-.15,u+d*k));if(free(w,c,s))return {u:c,w:s};}return null;}
  /* Commerces puis portes : Map id de bâtiment → façades, mêmes entrées → même résultat. */
  function plan(features,bounds){
    const F=facades(features,bounds),by=new Map(),stats={shops:0,placed:0,doors:0,seats:0},grid=new Map(),S=24,add=(w,o)=>{w.used.push([o.u-o.w/2-.12,o.u+o.w/2+.12]);let l=by.get(w.id);if(!l)by.set(w.id,l=[]);l.push({...o,a:w.a,t:w.t,o:w.o,car:w.car});};
    for(const w of F.out){const m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],k=floor(m[0]/S)+'/'+floor(m[1]/S);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(w);}
    const pois=[];for(const f of features){const p=f.properties||{};if(p['soma:layer']!=='pois'||metric(f)?.type!=='Point'||!street(p))continue;const k=trade(p);if(k)pois.push({k,q:metric(f).coordinates,p,id:String(p.canonical_id||f.id)});}
    pois.sort((a,b)=>a.id<b.id?-1:1);
    for(const o of pois){stats.shops++;const [x,y]=o.q,list=[];for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)for(const w of grid.get((floor(x/S)+i)+'/'+(floor(y/S)+j))||[]){const d=off(x,y,w.a,w.b);if(d>14||w.l<2.4)continue;list.push([d+max(0,w.road-7)*1.2,w]);}
      list.sort((a,b)=>a[0]-b[0]||a[1].a[0]-b[1].a[0]);const h=hash(o.id),big=K[o.k][2].includes('v');
      for(const [d,w] of list.slice(0,5)){if(d>26)break;const u=(x-w.a[0])*w.t[0]+(y-w.a[1])*w.t[1],r=room(w,u,(big?5.2:3.6)+(h%5)*.35,2.3);if(!r)continue;const seats=o.p.outdoor_seating==='yes'&&w.car>2.2;stats.placed++;stats.seats+=seats;add(w,{...r,k:o.k,h,seats,poi:o.id,hours:o.p.opening_hours||null});break;}}
    const best=new Map();for(const w of F.out)if(w.road<16&&w.l>2.6){const b=best.get(w.id);if(!b||w.road-w.l*.15<b.road-b.l*.15)best.set(w.id,w);}
    for(const [id,w] of best){const h=hash(id),wide=w.area>260&&w.l>9&&h%3===0,r=room(w,w.l*(.3+.4*(h%7)/6),wide?2.7:1.35,1.2);if(r){stats.doors++;add(w,{...r,w:min(r.w,wide?2.7:1.35),k:wide?'cochere':'porte',h});}}
    return {by,stats};
  }

  /* Capitales en traits : grille 4 × 6, segments x0 y0 x1 y1. */
  const L={A:'0004 0426 2644 4440 0242',B:'0006 0636 3645 4534 0333 3342 4231 3100',C:'4516 1605 0501 0110 1041',D:'0006 0626 2644 4442 4220 2000',E:'0006 0040 0646 0333',F:'0006 0646 0333',G:'4516 1605 0501 0110 1040 4043 4323',H:'0006 4046 0343',I:'2026',J:'4641 4130 3010 1001',K:'0006 0346 0340',L:'0006 0040',M:'0006 0623 2346 4640',N:'0006 0640 4046',O:'1030 3041 4145 4536 3616 1605 0501 0110',P:'0006 0636 3645 4534 3403',Q:'1030 3041 4145 4536 3616 1605 0501 0110 2240',R:'0006 0636 3645 4534 3403 2340',S:'4536 3616 1605 0504 0413 1333 3342 4241 4130 3010 1001',T:'0646 2026',U:'0601 0110 1030 3041 4146',V:'0620 2046',W:'0610 1023 2330 3046',X:'0046 0640',Y:'0623 4623 2320',Z:'0646 4600 0040','-':'1333'};
  function strokes(text){const out=[];let x=0;for(const c of text){for(const s of (L[c]||'').split(' '))if(s)out.push([x+ +s[0],+s[1],x+ +s[2],+s[3]]);x+=c===' '?3:c==='I'?5.4:5.6;}return {out,width:max(1,x-1.6)};}

  /* Dessine une façade. `base` : altitude du bas du volume natif ; `at(x,z)` : altitude du sol ou null ; `lift` : hauteur de l'égout. */
  function draw(g,f,local,base,at,lift){
    const A=local(f.a),B=local([f.a[0]+f.t[0],f.a[1]+f.t[1]]),t=[B[0]-A[0],B[1]-A[1]],O=local([f.a[0]+f.o[0],f.a[1]+f.o[1]]),o=[O[0]-A[0],O[1]-A[1]],H=f.w/2,flip=t[0]*o[1]-t[1]*o[0]<0,way=flip?-1:1;
    const P=(u,y,d)=>[A[0]+t[0]*(f.u+u)+o[0]*d,y,A[1]+t[1]*(f.u+u)+o[1]*d],mul=(c,k)=>c.map(v=>v*k),N=[o[0],0,o[1]];
    const q=(a,b,c,d,n,col)=>flip?g.quad(d,c,b,a,n,col):g.quad(a,b,c,d,n,col);
    const rect=(u0,u1,y0,y1,d,c)=>q(P(u0,y0,d),P(u1,y0,d),P(u1,y1,d),P(u0,y1,d),N,c);
    const block=(u0,u1,y0,y1,d0,d1,c)=>{rect(u0,u1,y0,y1,d1,c);q(P(u1,y0,d1),P(u1,y0,d0),P(u1,y1,d0),P(u1,y1,d1),[t[0],0,t[1]],mul(c,.9));q(P(u0,y0,d0),P(u0,y0,d1),P(u0,y1,d1),P(u0,y1,d0),[-t[0],0,-t[1]],mul(c,.9));q(P(u0,y1,d1),P(u1,y1,d1),P(u1,y1,d0),P(u0,y1,d0),[0,1,0],mul(c,1.05));};
    const foot=[-H,0,H].map(u=>{const p=P(u,0,.5);return at(p[0],p[2]);});if(foot.some(v=>v===null||!Number.isFinite(v)))return null;
    const y=max(...foot)-base,low=min(...foot)-base;if(y-low>1.3||y<-3)return null;const shop=!!K[f.k],need=shop?3.35:f.k==='cochere'?3.6:2.75;if(lift-y<need)return null;
    const stone=[.70,.66,.58],r=n=>(f.h>>>n)%997/997;
    if(!shop){const top=f.k==='cochere'?3.3:2.45,wood=[[.20,.30,.27],[.34,.21,.14],[.18,.25,.34],[.42,.14,.13],[.30,.31,.30],[.46,.36,.24]][f.h%6];
      block(-H-.14,H+.14,low-.05,y+top+.16,0,.09,stone);rect(-H,H,y+.03,y+top-.5,.10,wood);rect(-H,H,y+top-.44,y+top,.10,[.03,.05,.08]);
      const n=f.k==='cochere'?2:1;for(let i=0;i<n;i++){const a=-H+i*2*H/n+.12,b=-H+(i+1)*2*H/n-.12;rect(a,b,y+.18,y+top*.36,.12,mul(wood,1.22));rect(a,b,y+top*.42,y+top-.62,.12,mul(wood,1.22));}
      rect(-.03,.03,y+.03,y+top-.5,.13,mul(wood,.6));block(H-.34,H-.26,y+.98,y+1.1,.10,.17,[.62,.52,.28]);if(r(3)>.45)block(H+.2,H+.36,y+1.25,y+1.5,0,.05,[.55,.56,.55]);return {y,foot:low};}
    const [word,fam,opt]=K[f.k],hue=HUE[fam],neon=hue[2]?null:NEON[f.h%3],body=mul(hue[0],.92+.16*r(5)),panel=hue[1],shut=opt.includes('r'),glow=f.k==='bar'||f.k==='nightclub'?[1.5,.70,.62]:fam===3||fam===5?[1.2,1.38,1.45]:[1.6,1.12,.62];
    block(-H,H,low-.05,y+3.02,0,.12,body);block(-H-.05,H+.05,y+3.02,y+3.12,0,.2,mul(body,1.08));rect(-H+.1,H-.1,y+2.42,y+2.94,.14,panel);
    if(shut){rect(-H+.14,H-.14,y+.04,y+2.36,.14,[.36,.37,.37]);for(let k=.3;k<2.3;k+=.24)rect(-H+.14,H-.14,y+k,y+k+.05,.15,[.27,.28,.28]);if(r(7)>.4){const c=NEON[(f.h>>>4)%3].map(v=>v*.5),x=-H*.5+r(9)*H*.6;for(let i=0;i<5;i++)rect(x+i*.22,x+i*.22+.16,y+.6+((f.h>>>i)%5)*.1,y+1.25+((f.h>>>i+3)%5)*.09,.16,mul(c,.8+.1*i));}}
    else{const door=H>1.35?(f.h&1?1:-1)*(H-.72):0,panes=[];if(H>1.35){const a=door>0?-H+.14:-H+1.34,b=door>0?H-1.34:H-.14,n=max(1,Math.round((b-a)/1.35));for(let i=0;i<n;i++)panes.push([a+(b-a)*i/n+.04,a+(b-a)*(i+1)/n-.04]);}else{panes.push([-H+.12,-.5],[.5,H-.12]);}
      for(const [a,b] of panes){if(b-a<.25)continue;rect(a,b,y+.52,y+2.34,.14,glow);rect(a-.02,b+.02,y+.1,y+.44,.135,mul(body,1.15));
        const n=max(1,floor((b-a)/.45));for(let i=0;i<n;i++){const x=a+(i+.5)*(b-a)/n,h=.18+.34*((f.h>>>i*3)%7)/6;rect(x-.13,x+.13,y+.54,y+.54+h,.15,[[.55,.36,.2],[.7,.6,.42],[.35,.42,.4],[.62,.25,.2],[.32,.3,.42]][(f.h>>>i*2)%5]);}}
      rect(door-.46,door+.46,y+.03,y+2.3,.14,[.05,.075,.10]);rect(door-.46,door+.46,y+.03,y+.3,.15,mul(body,.8));rect(door+.3,door+.35,y+.9,y+1.35,.17,[.75,.72,.62]);}
    if(word){const s=strokes(word),h=min(.32,(f.w-.5)/s.width*6),k=h/6,x0=-s.width*k/2,y0=y+2.68-h/2,c=neon||hue[2],e=k*.42;for(const [a,b,m,n] of s.out){const l=hypot(m-a,n-b)||1,px=-(n-b)/l*e,py=(m-a)/l*e,X=v=>(x0+v*k)*way,Y=v=>y0+v*k,ex=(m-a)/l*e*.8,ey=(n-b)/l*e*.8;const z=[[-ex-px,-ey-py,a,b],[ex-px,ey-py,m,n],[ex+px,ey+py,m,n],[-ex+px,-ey+py,a,b]].map(([u,v,c,d])=>P(X(c)+u*way,Y(d)+v,.16));if(way<0)z.reverse();q(...z,N,c);}}
    if(opt.includes('s')&&r(11)>.3){const c=[[.62,.18,.15],[.17,.40,.32],[.80,.68,.42],[.19,.33,.48],[.74,.42,.20]][(f.h>>>6)%5],n=max(4,Math.round(f.w/.42)),out=.95+.4*r(13),yt=y+2.42,yb=y+2.12,D=hypot(out,.3),no=[o[0]*.3/D,out/D,o[1]*.3/D];
      for(let i=0;i<n;i++){const a=-H+i*f.w/n,b=a+f.w/n,k=i&1?[.90,.86,.76]:c;q(P(a,yb,out+.14),P(b,yb,out+.14),P(b,yt,.14),P(a,yt,.14),no,k);q(P(b,yb-.01,out+.14),P(a,yb-.01,out+.14),P(a,yt-.01,.14),P(b,yt-.01,.14),no.map(v=>-v),mul(k,.6));rect(a,b,yb-.2,yb,out+.14,mul(k,.94));}}
    if(opt.includes('c')){const s=H-.1,c=[.25,1.9,.6];for(const [w,h] of [[.16,.5],[.5,.16]])for(const k of [1,-1]){const u=s,a=.45-w/2,b=.45+w/2,y0=y+3.0-h/2+.35,z=[P(u+.05*k,y0,a),P(u+.05*k,y0,b),P(u+.05*k,y0+h,b),P(u+.05*k,y0+h,a)];if(k>0)z.reverse();q(...z,[t[0]*k,0,t[1]*k],c);}block(s-.03,s+.03,y+3.3,y+3.36,.1,.5,[.2,.21,.22]);}
    if(f.seats)for(let i=0,n=max(1,min(4,floor(f.w/1.5)));i<n;i++){const u=-H+(i+.5)*f.w/n,p=P(u,0,1.75),h=at(p[0],p[2]);if(h===null||abs(h-base-y)>.8)continue;table(g,p[0],h-base,p[2],o,f.h+i);}
    return {y,foot:low};
  }
  const WOOD=[.46,.32,.19],IRON=[.13,.15,.16],STEEL=[.52,.55,.56];
  function table(g,x,y,z,o,h){g.cyl(x,y+.70,z,.34,.035,[.62,.60,.55],8);g.cyl(x,y,z,.03,.7,IRON,5);g.cyl(x,y,z,.2,.03,IRON,7);const c=[[.60,.20,.16],[.17,.36,.31],[.70,.55,.26],[.20,.30,.42]][h%4];for(const s of [1,-1]){const a=x-o[1]*.62*s,b=z+o[0]*.62*s;g.box(a,y+.43,b,.38,.04,.38,c);g.cyl(a,y,b,.03,.43,IRON,4);g.box(a-o[1]*.18*s,y+.47,b+o[0]*.18*s,abs(o[1])>.7?.05:.38,.4,abs(o[1])>.7?.38:.05,c);}}
  /* Mobilier relevé : `g` est déjà posé sur le sol ; l'orientation, quand la source la donne, suit le tag `direction`. */
  const compass={N:0,NE:45,E:90,SE:135,S:180,SW:225,W:270,NW:315};
  function furnish(g,x,z,p,id=''){
    const k=p.amenity||p.tourism||'',h=hash(id),deg=compass[p.direction]??(Number.isFinite(Number(p.direction))&&p.direction!==''&&p.direction!=null?Number(p.direction):null),side=deg===null?h&1:Math.round(deg/90)&1,bar=(u,y,v,w,ht,d,c)=>side?g.box(x+v,y,z+u,d,ht,w,c):g.box(x+u,y,z+v,w,ht,d,c);
    switch(k){
      case 'bench':for(const v of [-.16,0,.16])bar(0,.43,v,1.7,.04,.12,WOOD);if(p.backrest!=='no')for(const y of [.62,.78])bar(0,y,.25,1.7,.1,.04,WOOD);for(const u of [-.7,.7]){bar(u,0,0,.06,.43,.42,IRON);bar(u,.43,.25,.06,.45,.05,IRON);}return k;
      case 'waste_basket':g.cyl(x,.12,z,.2,.68,[.20,.30,.28],8);g.cyl(x,.8,z,.22,.05,STEEL,8);g.cyl(x,0,z,.05,.14,IRON,5);return k;
      case 'recycling':case 'waste_disposal':{const c=[[.16,.38,.24],[.60,.50,.14],[.17,.32,.46]][h%3];g.box(x,.08,z,1.25,1.25,1.05,c);g.box(x,1.33,z,1.3,.12,1.1,c.map(v=>v*.7));bar(0,.95,.54,.4,.16,.03,[.05,.05,.06]);return k;}
      case 'bicycle_parking':{const n=max(2,min(6,Math.round((Number(p.capacity)||6)/2)));for(let i=0;i<n;i++){const u=(i-(n-1)/2)*.85;for(const v of [-.38,.38])bar(u,0,v,.045,.8,.045,STEEL);bar(u,.8,0,.045,.045,.8,STEEL);}return k;}
      case 'bicycle_rental':for(let i=0;i<5;i++){const u=(i-2)*.75;bar(u,0,0,.22,.75,.3,[.20,.36,.44]);bar(u,.75,0,.22,.05,.3,[.35,1.5,1.4]);}return k;
      case 'post_box':bar(0,.55,0,.46,.7,.34,[.86,.68,.12]);bar(0,0,0,.12,.55,.12,IRON);bar(0,1.02,.18,.3,.04,.02,[.05,.05,.05]);return k;
      case 'fountain':{const R=2.1;for(let i=0;i<12;i++){const a=i*Math.PI/6;g.cyl(x+Math.cos(a)*R,0,z+Math.sin(a)*R,.6,.5,[.72,.68,.60],6);}g.cyl(x,.02,z,R,.32,[.10,.30,.36],16);g.cyl(x,0,z,.3,1.5,[.74,.70,.62],8);g.cyl(x,1.5,z,.75,.14,[.74,.70,.62],10);return k;}
      case 'drinking_water':g.cyl(x,0,z,.16,1.05,[.18,.32,.27],8);g.cyl(x,1.05,z,.2,.1,[.18,.32,.27],8);bar(.2,.72,0,.18,.05,.05,[.65,.52,.25]);return k;
      case 'charging_station':bar(0,0,0,.42,1.55,.26,[.80,.82,.82]);bar(0,1.05,.135,.26,.3,.01,[.35,1.6,1.5]);return k;
      case 'vending_machine':case 'atm':bar(0,0,0,.7,1.7,.5,[.22,.28,.34]);bar(0,.85,.255,.5,.6,.01,[.4,1.5,1.45]);return k;
      case 'public_bookcase':bar(0,.2,0,.8,1.5,.4,WOOD);bar(0,.35,.205,.7,1.2,.01,[.06,.09,.11]);return k;
      case 'artwork':if(/mural|graffiti|mosaic/.test(p.artwork_type||''))return null;g.box(x,0,z,1,.7,1,[.74,.70,.62]);g.cyl(x,.7,z,.3,1.1,[.40,.42,.36],7);g.cyl(x,1.75,z,.2,.5,[.40,.42,.36],7);return k;
    }
    return null;
  }
  const API={version:'0.79.0',TRADES:K,trade,facades,plan,strokes,draw,furnish};root.__SOMA_RUE79__=API;if(node){module.exports=API;return;}

  const plans=new WeakMap(),errors=[],err=e=>{const s=String(e?.message||e);if(errors.length<8&&!errors.includes(s))errors.push(s);},total={cells:0,shops:0,placed:0,doors:0,seats:0,drawn:0,furniture:0},real=z=>!!z?.v50Record?.v53Validated&&!z.v50Record.v53Synthetic;
  const planOf=z=>{const r=z.v50Record;let p=plans.get(r);if(!p){p=plan(r.featureCollection.features,r.boundsL93);plans.set(r,p);total.cells++;for(const k of ['shops','placed','doors','seats'])total[k]+=p.stats[k];}return p;};
  const A=root.__SOMA_ARCH68__,native=A.render,once=new WeakMap(),shown=new WeakMap();
  /* Après le mur natif : un lieu de fiction qui masque l'immeuble masque donc aussi sa vitrine. */
  root.__SOMA_ARCH68__={...A,render(z,g,rings,p,id,index,part,helpers){const before=z.v50Footprints?.length,ok=native(z,g,rings,p,id,index,part,helpers);
    if(ok&&real(z))try{const list=planOf(z).by.get(p.canonical_id||id),foot=z.v50Footprints[before];let seen=once.get(z.v50Footprints);if(!seen)once.set(z.v50Footprints,seen=new Set());
      if(list&&foot&&!foot.openStructure&&!(foot.minHeight>0)&&!seen.has(id)){seen.add(id);const base=g.__v56?.kind==='rigid'?g.__v56.height:0,T=root.__SOMA_TERRAIN56__,at=(x,q)=>T?.activeFor?.(z)?T.ground(z,x,q):0;for(const f of list)if(draw(g,f,q=>z.v50Projector.toLocal(q),base,at,foot.height)){total.drawn++;if(f.poi){const c=z.v50Projector.toLocal([f.a[0]+f.t[0]*f.u,f.a[1]+f.t[1]*f.u]);let l=shown.get(z.v50Footprints);if(!l)shown.set(z.v50Footprints,l=[]);l.push({poi:f.poi,k:f.k,hours:f.hours,x:c[0],z:c[1],nx:f.o[0],nz:-f.o[1]});}}}}catch(e){err(e);}
    return ok;}};
  API.point=(z,g,q,p,id)=>{try{if(real(z)&&street(p)&&furnish(g,q[0],q[1],p,String(id)))total.furniture++;}catch(e){err(e);}};
  /* Commerces réellement dessinés dans une cellule construite. */
  API.fronts=z=>shown.get(z?.v50Footprints)||[];
  API.status=()=>({...total,errors:errors.slice()});
})(typeof window!=='undefined'?window:globalThis);
