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
  gl.uniform4f(loc.lamp,v.x+.72*Math.sin(yaw),(ground?.height??(v.y||0))+.81,
    v.z+.72*Math.cos(yaw),1.);
  gl.uniform3fv(loc.ray,normalize78(Math.sin(dir),ground?.forward[1]||0,Math.cos(dir)));
}
function normalize78(x,y,z){
  const d=Math.hypot(x,y,z);
  return [x/d,y/d,z/d];
}
function queue78(g,v,lod) {
  if(v.kind!=='streetBike'||v.ai||!v.pilotable||v.hidden||lod>0||!zone?.vehicles?.includes(v))return false;
  const ridden=state.driving===v.id;
  if(!ridden&&(Math.hypot(v.x-camera.x,v.z-camera.z)>15||g.cigale78?.some(item=>!item.ridden)))return false;
  const terrain=window.__SOMA_TERRAIN56__;
  const ground=terrain?.activeFor(zone)?terrain.poseVehicle(v):null;
  (g.cigale78??=[]).push({v,ground,ridden});
  return true;
}
function draw78(renderer,geo,vp,eye,weather) {
  const items=geo.cigale78;
  if(geo.cigaleLamp78&&items){
    for(const item of items)item.headlight=item.v===geo.cigaleLamp78;
  }
  if(!!items?.some(item=>item.ridden)!==last78.ridden)
    document.body.toggleAttribute('data-cigale-mounted',!last78.ridden);
  if(!items?.length){
    if(last78.count)last78={draws:last78.draws,count:0,ridden:false,id:null};
    return;
  }
  const gl=renderer.gl;
  try {
    rig78.draw(gl,vp,eye,items,weather,state.time,!!state.settings?.reduceMotion);
    const {v,ridden}=items.find(item=>item.ridden)||items[0];
    last78={...rig78.pose.snapshot(v),draws:last78.draws+1,count:items.length,id:v.id,ridden,
      headlight:v===geo.cigaleLamp78,
      lean:v.lean||0,steering:v.steering||0,mesh:rig78.stats(gl)};
  } finally {
    gl.useProgram(renderer.p);gl.bindVertexArray(renderer.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,renderer.db);
    delete geo.cigale78;
  }
}
window.__SOMA_CIGALE78__=Object.freeze({
  beam:beam78,light:light78,queue:queue78,draw:draw78,advance:rig78.pose.advance,studio:studio78,
  snapshot:()=>structuredClone(last78)
});
