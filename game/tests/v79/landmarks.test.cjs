'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const L=require('../../src/v79/landmarks-runtime.js');
const codex=require('../../src/v79/codex-runtime.js');
const cyber=require('../../src/v79/cyberspace-runtime.js');
const GAME=path.resolve(__dirname,'../..');
const manifest=JSON.parse(fs.readFileSync(path.join(GAME,'art/illustrations/manifest.json'),'utf8'));
const ZONE_TYPES=['exterior','periphery','high','low','metro','courtyard','interiorA','interiorB','interiorC','garage','social','service','route','police','annex'];

test('catalogue: at least 6 canon places on distinct real buildings, all marked as fiction',()=>{
  assert(L.LANDMARKS.length>=6);
  assert.equal(new Set(L.LANDMARKS.map(l=>l.id)).size,L.LANDMARKS.length);
  assert.equal(new Set(L.LANDMARKS.map(l=>l.target)).size,L.LANDMARKS.length);
  for(const l of L.LANDMARKS){
    assert.match(l.target,/^osm\/(way|relation)\/\d+$/,l.id);
    assert.match(l.cell,/^V52-MC-/,l.id);
    assert(l.realName&&l.name&&l.lore.length>80,l.id);
    assert(L.STYLES[l.style],l.id);
    // Place illustration of the art wave (its presence in manifest.json is checked by art_wave.test.cjs).
    assert.equal(l.art,'lieu-'+l.id,l.id);
    const [district,type]=l.zone.split('-');assert.equal(district,l.district,l.id);assert(ZONE_TYPES.includes(type),l.zone);
    assert.equal(L.landmarkFor(l.target,null),l);
  }
  assert.equal(L.landmarkFor('osm/way/1',undefined),null);
  assert(L.LANDMARKS.some(l=>l.name==='Station Zéro'&&/Saint-Charles/.test(l.realName)));
});

test('factions follow the Codex and their art exists',()=>{
  for(const [district,f] of Object.entries(L.FACTIONS)){
    const c=codex.factions.find(x=>x.district===district);assert(c,district);
    for(const k of ['faction','accent','contact','role','portrait','poster'])assert.equal(f[k],c[k==='poster'?'poster':k],district+'.'+k);
    for(const img of [f.portrait,f.poster,'logo-'+district])assert(manifest[img]&&fs.existsSync(path.join(GAME,'art/illustrations',manifest[img].file)),img);
  }
});

test('render mask collapses then restores the exact floats',()=>{
  const arr=new Float32Array(9*6).map((_,i)=>i*1.5+.25),orig=arr.slice();
  const r={start:9,end:36,fp:L.fingerprint(arr,9,36)};
  assert(L.sameFingerprint(arr,r));
  const backup=L.collapseRange(arr,9,36);
  for(let i=9;i<36;i+=9)assert.deepEqual([arr[i],arr[i+1],arr[i+2]],[orig[9],orig[10],orig[11]]);
  assert.deepEqual(Array.from(arr.slice(0,9)),Array.from(orig.slice(0,9)));
  assert.deepEqual(Array.from(arr.slice(36)),Array.from(orig.slice(36)));
  assert(L.restoreRange(arr,9,backup));assert.deepEqual(Array.from(arr),Array.from(orig));
  assert.equal(L.collapseRange(arr,9,40),null);assert.equal(L.collapseRange(arr,0,9*7),null);assert.equal(L.collapseRange(arr,9,9),null);
  const moved=arr.slice();moved[9]+=1;assert.equal(L.sameFingerprint(moved,r),false);
  // A JS array recorded at build time against its Float32Array upload.
  const js=[0.1,0.2,0.3,1,1,1,1,1,1, 0.7,0.8,0.9,1,1,1,1,1,1];
  assert(L.sameFingerprint(Float32Array.from(js),{start:0,end:18,fp:L.fingerprint(js,0,18)}));
});

const square={rings:[[[0,0],[20,0],[20,10],[0,10],[0,0]]],walls:[[[0,0],[20,0]],[[20,0],[20,10]],[[20,10],[0,10]],[[0,10],[0,0]]],
  triangles:[[[0,0],[20,0],[20,10]],[[0,0],[20,10],[0,10]]],area:200};
function cross(a,b,c){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];}

test('walls point outward, holes included',()=>{
  const w=L.wallsOf(square);assert.equal(w.length,4);
  for(const x of w){const px=x.mid[0]+x.n[0]*.5,pz=x.mid[1]+x.n[2]*.5;assert.equal(L.inRings(square.rings,px,pz),false);}
  const court={rings:[square.rings[0],[[5,3],[15,3],[15,7],[5,7],[5,3]]],walls:[[[5,3],[15,3]]]};
  const [h]=L.wallsOf(court);assert(L.inRings([court.rings[1]],h.mid[0]+h.n[0]*.5,h.mid[1]+h.n[2]*.5),'courtyard wall faces the courtyard');
});

test('fictional volume stays on the footprint, from the ground to the source height, front faces outward',()=>{
  for(const lm of L.LANDMARKS){
    const v=L.overlayGeometry({mesh:square,bottom:41.7,top:60,base:42},lm);
    assert(v.length>0&&v.length%27===0,lm.id);
    for(let i=0;i<v.length;i+=27){
      const P=k=>[v[i+k*9],v[i+k*9+1],v[i+k*9+2]],n=[v[i+3],v[i+4],v[i+5]];
      for(const p of [P(0),P(1),P(2)]){
        assert(p[0]>=-.2&&p[0]<=20.2&&p[2]>=-.2&&p[2]<=10.2,'inside footprint +20 cm');
        assert(p[1]>=41.7-1e-4&&p[1]<=60.05+1e-4,'between ground and roof');
      }
      const g=cross(P(0),P(1),P(2)),len=Math.hypot(...g);
      if(len>1e-9)assert(g[0]*n[0]+g[1]*n[1]+g[2]*n[2]>0,'front face along its normal');
      assert(Math.abs(Math.hypot(...n)-1)<1e-6);
    }
  }
  assert.equal(L.overlayGeometry({mesh:square,bottom:10,top:10.5,base:10},L.LANDMARKS[0]).length,0);
});

test('facade texture: wall bodies come first and are the only textured range',()=>{
  for(const lm of L.LANDMARKS){
    const v=L.overlayGeometry({mesh:square,bottom:41.7,top:60,base:42},lm);
    assert.equal(v.bodyFloats,4*6*9,'one body quad (6 vertices) per wall');
    for(let i=0;i<v.bodyFloats;i+=9)assert.equal(Math.abs(v[i+4]),0,'bodies are vertical walls');
    const r=L.drawRanges(10,v.length/9,v.bodyFloats/9,lm.style);
    assert.deepEqual(r,[{first:10,count:24,style:lm.style},{first:34,count:v.length/9-24,style:null}]);
    assert.equal(L.facadeId(lm.style),'texture-facade-'+lm.style);
  }
  assert.deepEqual(L.drawRanges(0,12,0,'hall'),[{first:0,count:12,style:null}]);
  assert.deepEqual(L.drawRanges(0,12,99,'hall'),[{first:0,count:12,style:'hall'}]);
  assert.deepEqual(Object.keys(L.STYLES).sort(),['civic','clinic','hall','tower','vault','warehouse']);
  assert(Object.keys(L.STYLES).length<=L.MAX_TEXTURES,'one facade texture per style fits the budget');
  const src=fs.readFileSync(path.join(GAME,'src/v79/landmarks-runtime.js'),'utf8');
  assert.match(src,/S\.facades\)if\(!styles\.has\(style\)\)\{if\(g&&e\.tex\)g\.deleteTexture/,'facade textures freed with the far zones');
});

test('sign wall, E point and sign height',()=>{
  const free=(x,z)=>!L.inRings(square.rings,x,z)&&z>-50; // everything outside is walkable
  const pick=L.chooseSignWall(square,free);assert(pick);assert.equal(Math.round(pick.wall.len),20);
  assert.equal(L.inRings(square.rings,pick.stand[0],pick.stand[1]),false);
  const blockedSouth=(x,z)=>free(x,z)&&z>=0;const p2=L.chooseSignWall(square,blockedSouth);assert(p2.stand[1]>10,'north wall when the south side is blocked');
  assert.equal(L.chooseSignWall(square,()=>false),null);
  for(const [ground,top] of [[42,60],[42,49],[42,46.5],[0,130]]){
    const s=L.signPanel(pick.wall,ground,top);
    assert(s.y-s.h/2>=ground+3.4-1e-9,'above head height');assert(s.w>=4&&Math.abs(s.w/s.h-4)<1e-9);
    if(top-ground>9)assert(s.y+s.h/2<=top-.4+1e-9,'below the cornice');
  }
  const c=L.crownPanel({mesh:square,top:60});assert(c.y-c.h/2>60&&c.x===8&&c.w>=8);
});

test('operations and contracts that target a place are listed',()=>{
  const ops=[{id:'act4',title:'Le bail du réel',steps:[{zone:'couronne-low',label:'Copier le registre'},{zone:'couronne-annex',label:'Remettre la copie'}]}];
  const contracts=[{id:'station-bail-clair',title:'Le bail en clair',steps:['couronne-exterior','couronne-service','station-social'],
    stepLabels:['a','b','c'],deskZone:'station-exterior'}];
  assert.deepEqual(L.operationsFor('couronne-annex',ops,contracts).map(L.operationLine),['Opération « Le bail du réel » — étape 2 : Remettre la copie']);
  assert.deepEqual(L.operationsFor('station-exterior',ops,contracts).map(o=>o.label),['Remise au bureau des contrats']);
  assert.deepEqual(L.operationsFor('couronne-exterior',ops,contracts).map(o=>[o.kind,o.step]),[['contract',1]]);
  assert.deepEqual(L.operationsFor('port-annex',null,undefined),[]);
});

test('Codex page escapes text and shows what each place covers',()=>{
  const html=L.codexHTML([{name:'<b>X</b>',faction:'F',accent:'#fff',cell:'V52-MC-14',realName:'Gare "réelle"',target:'osm/way/1',zoneTitle:'Z',ops:[]}],false);
  assert.match(html,/&lt;b&gt;X&lt;\/b&gt;/);assert.match(html,/Recouvre : Gare &quot;réelle&quot; \(osm\/way\/1\)/);
  assert.match(html,/Afficher les lieux réels/);assert.match(L.codexHTML([],true),/Lieux réels affichés/);
});

test('dive refusals match the cyberspace transition and the setting defaults to fiction',()=>{
  for(const s of [{busy:true,alive:true,driving:false},{busy:false,alive:false,driving:false},{busy:false,alive:true,driving:true},{busy:false,alive:true,driving:false}])
    assert.equal(L.diveRefusal(s),cyber.refusal(s));
  assert.equal(L.showReal(null),false);assert.equal(L.showReal({}),false);assert.equal(L.showReal({showRealPlaces:'yes'}),false);
  assert.equal(L.showReal({showRealPlaces:true}),true);assert.equal(L.SETTING,'showRealPlaces');
});
