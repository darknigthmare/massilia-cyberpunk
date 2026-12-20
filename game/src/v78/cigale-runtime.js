// The title inspector and campaign use separate GL contexts. Geometry is
// requested only from the native visible-vehicle pass, never from traffic AI.
const rig78=makeCigaleRender();
const studio78=makeCigaleStudio(rig78);
let last78={draws:0,count:0,ridden:false,id:null};
// Use the world-space position of each visible surface, including ramps,
// markings and vehicles. No flat projector drawn through the front tyre.
const beam78=`
  uniform vec4 uLamp78;
  uniform vec3 uRay78;
  vec3 lightRoad78(vec3 albedo) {
    vec3 p=vPos-uLamp78.xyz;
    float z=dot(p,uRay78);
    if(z<=0.||z>16.)return albedo;
    vec3 side=normalize(cross(vec3(0.,1.,0.),uRay78));
    float offset=dot(p,side),height=dot(p,cross(uRay78,side));
    vec2 spread=vec2(offset,height+z*.13)/vec2(.31+z*.39,.22+z*.27);
    float beam=(1.-smoothstep(.26,1.,length(spread)))*(1.-smoothstep(6.,16.,z));
    float cutoff=1.-smoothstep(-.09,.12,height-z*.013);
    float incidence=clamp(dot(vNormal,-normalize(p)),0.,1.);
    return albedo+(albedo+.1)*vec3(.62,.85,1.)*beam*cutoff*(.58+incidence)*uLamp78.w;
  }
`;
function light78(renderer,v){
  const gl=renderer.gl;
  const loc=renderer.cigaleUniforms??={
    lamp:gl.getUniformLocation(renderer.p,'uLamp78'),ray:gl.getUniformLocation(renderer.p,'uRay78')
  };
  if(!v){gl.uniform4f(loc.lamp,0,0,0,0);return;}
  const terrain=window.__SOMA_TERRAIN56__;
  const ground=terrain?.activeFor(zone)?terrain.poseVehicle(v):null;
  const yaw=v.heading||0,dir=yaw+(v.steering||0);
  const spec=vehicleSpec(v),front=spec.motorcycle?.72:spec.length*.48;
  gl.uniform4f(loc.lamp,v.x+front*Math.sin(yaw),(spec.flying?v.y:(ground?.height??(v.y||0)))+.81,
    v.z+front*Math.cos(yaw),1.);
  gl.uniform3fv(loc.ray,normalize78(Math.sin(dir),ground?.forward[1]||0,Math.cos(dir)));
}
function normalize78(x,y,z){
  const d=Math.hypot(x,y,z);
  return [x/d,y/d,z/d];
}
function queue78(g,v,lod) {
  if(v.hidden||!Object.hasOwn(VEHICLE_SPECS,v.kind)||!zone?.vehicles?.includes(v))return false;
  const ridden=state.driving===v.id,spec=vehicleSpec(v);
  if(!ridden&&(lod>0||Math.hypot(v.x-camera.x,(v.y||0)-camera.y,v.z-camera.z)>Math.max(16,spec.length*3)
    ||g.cigale78?.filter(item=>!item.ridden).length>=3))return false;
  const terrain=window.__SOMA_TERRAIN56__;
  const ground=spec.wheelRadius&&terrain?.activeFor(zone)?terrain.poseVehicle(v):null;
  (g.cigale78??=[]).push({v,ground,ridden});
  return true;
}
function weapon78(g) {
  const w=WEAPONS[state.weapon];
  if(!w||state.driving||v27IsCyber())return false;
  const still=state.settings?.reduceMotion,vm=v28VM;
  const blade=w.id==='blade',ads=blade?0:vm.ads;
  const step=still?0:Math.sin(vm.bob)*.008*(1-ads);
  const slash=blade&&!still?Math.sin(vm.blade*Math.PI):0;
  const kick=still?0:vm.shot,drop=vm.draw*.18+(still?0:vm.sprint*.04);
  const reload=reloadLeft>0?Math.sin(Math.PI*Math.min(1,reloadLeft/Math.max(.01,w.reload*v27Stats().reloadMult))):0;
  const held={
    position:[-.168*(1-ads)+step+slash*.27,-.157+ads*.058+step-drop-reload*.046+kick*.016,.46-kick*.029],
    angle:[-.054-kick*.095+drop*1.25-.35*slash,.13*(1-ads)+slash*.7,.056*(1-ads)-reload*.62],
    reload,left:v28State().view.weaponSide==='left',flash:!still&&!blade&&muzzle>0
  };
  g.radeWeapon={arm:true,v:{kind:w.id,x:0,z:0},held};
  return true;
}
function draw78(renderer,geo,vp,eye,weather) {
  const items=geo.cigale78||[],arm=geo.radeWeapon;
  for(const item of items)item.headlight=item.v===geo.cigaleLamp78;
  const current=items.find(item=>item.ridden)||items.find(item=>item.v.kind==='streetBike')||items[0];
  const mounted=!!current?.ridden&&!!(vehicleSpec(current.v).motorcycle||current.v.kind==='trike');
  document.body.toggleAttribute('data-cigale-mounted',mounted);
  if(!items.length&&!arm){
    last78={draws:last78.draws,count:0,ridden:false,id:null,weapon:null};
    return;
  }
  const gl=renderer.gl,still=!!state.settings?.reduceMotion;
  try {
    rig78.draw(gl,vp,eye,items,weather,state.time,still);
    if(arm){
      const view=M4.lookAt(M4.create(),[0,0,0],[0,0,1],[0,1,0]);
      const proj=M4.perspective(M4.create(),1.06,gl.drawingBufferWidth/gl.drawingBufferHeight,.045,2.4);
      gl.depthRange(0,.035);
      rig78.draw(gl,M4.mul(M4.create(),proj,view),[0,0,0],[arm],weather,state.time,still);
    }
    const v=current?.v;
    last78={...(v?rig78.pose.snapshot(v):{}),draws:last78.draws+1,count:items.length,id:v?.id??null,
      ridden:!!current?.ridden,headlight:!!current?.headlight,lean:v?.lean||0,steering:v?.steering||0,
      mesh:v?rig78.stats(gl,v.kind):null,vehicles:items.map(item=>item.v.kind),weapon:arm?.v.kind??null};
  } finally {
    if(arm)gl.depthRange(0,1);
    gl.useProgram(renderer.p);gl.bindVertexArray(renderer.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,renderer.db);
    delete geo.cigale78;delete geo.radeWeapon;
  }
}
window.__SOMA_CIGALE78__=Object.freeze({
  beam:beam78,light:light78,queue:queue78,draw:draw78,weapon:weapon78,advance:rig78.pose.advance,studio:studio78,
  snapshot:()=>structuredClone(last78)
});
