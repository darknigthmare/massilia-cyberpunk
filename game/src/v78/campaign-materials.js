/* Interpreted Mediterranean finishes for the playable centre. No surveyed
 * textures, replacement geometry or new observations of building materials.
 * The source vertex stream stays at nine floats. One separate byte per static
 * vertex selects the finish. Zero leaves the original program unchanged.
 */
(function (root) {
  'use strict';

  const groundCodes = Object.freeze({road:1, paved:2, foot:3, walk:4, unsealed:5, base:6, green:7});
  const mineral = new Set(['', 'stone', 'limestone', 'plaster', 'stucco', 'concrete',
    'render', 'sandstone', 'cement', 'masonry']);
  const pending = new WeakMap(), masks = new WeakMap();

  function mark(zone, vertices, start, code) {
    if (!code || vertices.length === start) return;
    let runs = pending.get(zone);
    if (!runs) pending.set(zone, runs = []);
    runs.push(start/9, vertices.length/9, code);
  }

  function ground(zone, vertices, start, layer) {
    mark(zone, vertices, start, groundCodes[layer]);
  }

  function wall(zone, vertices, start, tags) {
    const material = tags['building:facade:material'] || tags['building:material'] || '';
    if (!mineral.has(String(material).trim().toLowerCase())) return;
    // A raised storey does not meet the street. Suppress the plinth there.
    const raised = parseFloat(tags.min_height)>0 || Number(tags['building:min_level'])>0;
    mark(zone, vertices, start, raised ? 12 : 8);
  }

  function attach(vertices, bytes, zone) {
    const box = zone.v50Record.boundsL93;
    // Rebase near Marseille before conversion to floats. Local Z runs south.
    // A composite uses its active cell's centre, including for its neighbours.
    masks.set(vertices, {bytes, x:(box[0]+box[2])/2-892000, z:6250000-(box[1]+box[3])/2});
  }

  function finish(zone) {
    const runs = pending.get(zone);
    if (!runs) return;
    pending.delete(zone);
    const v = zone.static, bytes = new Uint8Array(v.length/9);
    for (let i=0; i<runs.length; i+=3) {
      const start = runs[i], end = runs[i+1], code = runs[i+2];
      if (code < 8) {
        bytes.fill(code, start, end);
        continue;
      }
      // Encode only the finish's height above its wall base in half metres.
      // The original NGF heights still determine all positions and lighting.
      let base = Infinity;
      for (let j=start; j<end; j++) base = Math.min(base, v[j*9+1]);
      for (let j=start; j<end; j++) bytes[j] = Math.min(255, code+Math.round((v[j*9+1]-base)*2));
    }
    attach(v, bytes, zone);
  }

  function compose(list, vertices) {
    if (!list.some(z => masks.has(z.static))) return;
    const bytes = new Uint8Array(vertices.length/9);
    let at = 0;
    for (const z of list) {
      const mask = masks.get(z.static);
      if (mask) bytes.set(mask.bytes, at);
      at += z.static.length/9;
    }
    attach(vertices, bytes, list[0]);
  }

  // A single repeatable, mip-filtered R8 noise field shared by all materials.
  // Deterministic xorshift32, 87,381 texels including mip levels, no network.
  function noiseField() {
    const data = new Uint8Array(256*256);
    let seed = 0x4d415353;
    for (let i=0; i<data.length; i++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      data[i] = seed >>> 24;
    }
    return data;
  }

  function init(renderer) {
    const gl = renderer.gl;
    gl.useProgram(renderer.p);
    renderer.origin78 = gl.getUniformLocation(renderer.p, 'uOrigin78');
    gl.uniform1i(gl.getUniformLocation(renderer.p, 'uNoise78'), 1);
    // Unit 0 remains reserved for the existing sign atlas.
    gl.activeTexture(gl.TEXTURE1);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, noiseField());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
  }

  function upload(renderer, vertices) {
    const gl = renderer.gl, mask = masks.get(vertices);
    if (!mask) {
      if (renderer.buffer78) gl.deleteBuffer(renderer.buffer78);
      renderer.buffer78 = null;
      return;
    }
    if (!renderer.buffer78) renderer.buffer78 = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, renderer.buffer78);
    gl.bufferData(gl.ARRAY_BUFFER, mask.bytes, gl.STATIC_DRAW);
    gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, renderer.sb);
    renderer.east78 = mask.x;
    renderer.south78 = mask.z;
  }

  function drawStatic(renderer) {
    const gl = renderer.gl;
    if (renderer.buffer78) {
      gl.uniform2f(renderer.origin78, renderer.east78, renderer.south78);
      gl.enableVertexAttribArray(3);
    }
    gl.drawArrays(gl.TRIANGLES, 0, renderer.staticCount);
    // Dynamic geometry in the same VAO uses the default zero attribute.
    if (renderer.buffer78) gl.disableVertexAttribArray(3);
  }

  const fragment = `
flat in float vFinish78;
in float vRise78;
uniform vec3 uCam;
uniform vec2 uOrigin78;
uniform sampler2D uNoise78;

float noise78(vec2 texels) {
  return texture(uNoise78,texels*(1.0/256.0)).r-0.5;
}

// Sample one repeatable texel per stone, including negative Lambert offsets.
float stone78(vec2 uv) {
  return texelFetch(uNoise78,ivec2(floor(uv))&ivec2(255),0).r-0.5;
}

// Stagger the paving courses. Filter the mortar and the narrow bevel in
// screen space before the joint interval collapses to less than a few pixels.
float joints78(vec2 uv,vec2 width) {
  float size=max(0.0001,max(width.x,width.y));
  if (size>=0.42) return 0.0;
  uv.x+=0.5*mod(floor(uv.y),2.0);
  vec2 cell=fract(uv);
  vec2 edge=min(cell,1.0-cell);
  float visible=1.0-smoothstep(0.13,0.42,size);
  float seam=min(edge.x,edge.y);
  float mortar=1.0-smoothstep(0.018-size*0.5,0.018+size*0.5,seam);
  float rim=1.0-smoothstep(0.01,0.045+size,abs(seam-0.041));
  float stone=stone78(uv);
  return visible*(0.12*stone-0.34*mortar+0.075*rim);
}

// Three staggered courses of pale limestone. Measure setbacks in metres
// so the bevels on a 68 cm by 26 cm block have the same physical width.
// Use the paving field's single stone lookup, with no second noise texture.
vec3 limestone78(vec2 uv,vec2 width,float grain,float runoff) {
  float size=max(width.x,width.y);
  if (size>=0.42) return vec3(0.0);
  uv.x+=0.5*mod(floor(uv.y),2.0);
  vec2 face=fract(uv)-0.5;
  vec2 edge=(0.5-abs(face))*vec2(0.68,0.26);
  float horizontal=step(edge.y,edge.x);
  float aa=max(0.001,0.5*mix(width.x*0.68,width.y*0.26,horizontal));
  float bevel=min(edge.x,edge.y)+0.005*grain+0.004*runoff;
  float mortar=1.0-smoothstep(0.005-aa,0.005+aa,bevel);
  float shoulder=1.0-smoothstep(0.011-aa,0.029+aa,bevel);
  // Top edges catch the sky. Undercuts retain a cool ambient shadow.
  float slope=mix(-0.54*sign(face.x),sign(face.y),horizontal);
  float stone=stone78(uv);
  vec3 tone=stone*vec3(0.25,0.22,0.17)+0.06*grain;
  tone+=shoulder*slope*vec3(0.25,0.28,0.32);
  return (1.0-smoothstep(0.13,0.42,size))*mix(tone,vec3(-0.37,-0.36,-0.33),mortar);
}

// Interpreted reflections of the night sky and two broad city-light lobes.
// The pooling pattern stays fixed in Lambert space. Only the highlights
// follow the eye. No scene capture or fabricated street lights are involved.
vec3 rain78(vec3 surface,vec2 world,float variation,float grit,float flecks,float joint) {
  float rain=clamp(uWet,0.0,1.0);
  vec3 n=normalize(vNormal);
  vec3 ray=vPos-uCam;
  vec3 eye=-ray*inversesqrt(max(dot(ray,ray),0.0001));
  float grazing=1.0-clamp(dot(eye,n),0.0,1.0);
  float sheen=grazing*grazing;
  vec3 reflected=reflect(-eye,n);

  // A rotated, mip-filtered noise octave breaks up the paving grid. Water
  // collects on gentle slopes. Filter the shoreline before it becomes subpixel.
  float basins=noise78(mat2(0.8,0.6,-0.6,0.8)*world*0.71);
  float level=0.65*basins+0.35*variation+0.085*flecks+0.025*grit+0.22*rain-0.21;
  float width=max(0.036,fwidth(level));
  float flatness=smoothstep(0.979,0.999,n.y);
  float pool=flatness*smoothstep(-width,width,level);
  float edge=flatness*(1.0-smoothstep(0.0,width+0.016,abs(level)));

  // Long highlights break up on the aggregate. Using world-space directions
  // keeps the reflected light independent of camera yaw and screen resolution.
  float ripple=0.08*flecks+0.06*grit+0.065*variation;
  float cyan=abs(dot(reflected.xz,vec2(0.89,-0.46))+ripple);
  float amber=abs(dot(reflected.xz,vec2(0.98,0.20))-ripple);
  float horizon=1.0-smoothstep(0.35,0.92,reflected.y);
  vec3 sky=vec3(0.21,0.35,0.47)+uFogColor;
  sky+=horizon*(vec3(0.05,0.56,0.78)*(1.0-smoothstep(0.0,0.15,cyan))
      +vec3(0.93,0.39,0.075)*(1.0-smoothstep(0.0,0.18,amber)));
  float film=0.13+0.31*pool+0.085*edge+0.05*grit;
  float specular=film*(0.40+1.13*sheen)*clamp(1.0+1.6*joint,0.35,1.0);
  return mix(surface,mix(surface*0.80,sky,specular),rain);
}

vec3 finish78(vec3 original,float wet,float nearby) {
  vec2 world=vPos.xz+uOrigin78;
  vec3 surface=vColor;
  if (vFinish78==8.0) {
    // Project along each wall, including oblique and split walls. Local
    // height places the mineral base course at the foot of the building.
    vec2 wall=vec2(dot(world,vec2(vNormal.z,-vNormal.x)),vPos.y);
    float wash=noise78(mat2(0.8,0.6,-0.6,0.8)*wall*1.9);
    float render=noise78(wall*73.0);
    float runoff=noise78(wall*vec2(7.3,0.81));
    float rise=vRise78;
    float aa=max(0.005,fwidth(rise));
    // Evaluate derivatives before branching on the interpolated height.
    // Above both the antialiased lip and the patina only the plaster remains.
    vec2 uv=vec2(wall.x/0.68,rise/0.26);
    vec2 width=fwidth(uv);
    // Sun-bleached lime, warm pigment showing through the plaster, and
    // narrow drainage streaks. All three reuse the existing filtered field.
    float streak=max(0.0,runoff-0.06)*(0.6+wash);
    float wear=0.68*wash+0.39*runoff+0.14*render;
    float worn=smoothstep(0.22,0.32,wear);
    float lime=smoothstep(0.17,0.29,wear)-worn;
    vec3 tint=1.0+0.17*render+wash*vec3(0.20,0.12,0.06)-streak*vec3(0.32,0.24,0.19);
    tint+=lime*vec3(0.22,0.20,0.17)-worn*vec3(0.19,0.15,0.08);
    if (rise>max(1.25,0.834+aa)) return mix(original,surface*tint,nearby);
    float base=1.0-smoothstep(0.78-aa,0.78+aa,rise);
    vec3 course=base>0.0?limestone78(uv,width,render,runoff):vec3(0.0);
    // A projecting cap with a lit arris and a dark drip groove beneath.
    float profile=1.0-smoothstep(0.04,0.18,aa);
    float cap=1.0-smoothstep(0.022,0.034+aa,abs(rise-0.799));
    float lip=1.0-smoothstep(0.004,0.013+aa,abs(rise-0.821));
    float shade=1.0-smoothstep(0.01,0.067+aa,abs(rise-0.751));
    float salts=(1.0-smoothstep(0.04,1.25,rise))*max(0.0,runoff+0.25);
    float damp=1.0-smoothstep(0.0,0.35+0.24*wash+0.17*runoff,rise);
    surface*=tint-salts*0.22-damp*vec3(0.33,0.28,0.19);
    surface*=mix(vec3(1.0),vec3(0.77,0.78,0.76)+course,base);
    surface*=1.0+profile*(0.18*cap-0.39*shade);
    surface+=lip*profile*vec3(0.10,0.092,0.075);
  } else {
    float grit=noise78(world*67.0);
    float variation=noise78(world*1.18);
    float flecks=(vFinish78==2.0||vFinish78==4.0)?0.0:noise78(world*15.5);
    float joint=0.0;
    if (vFinish78==1.0) {
      // Restrained, cool aggregate on the dark road palette.
      surface*=1.0+0.34*variation+0.39*grit+0.15*flecks;
      surface+=vec3(0.036,0.041,0.045)*max(0.0,grit+flecks*0.45);
    } else if (vFinish78==2.0 || vFinish78==4.0) {
      vec2 size=vFinish78==2.0?vec2(0.32,0.18):vec2(0.72,0.48);
      joint=joints78(world/size,fwidth(world/size));
      surface*=1.0+joint+0.12*variation+0.19*grit;
    } else if (vFinish78==7.0) {
      surface*=1.0+0.27*variation+0.36*grit+0.24*flecks;
      surface+=vec3(0.038,0.053,0.018)*max(0.0,flecks+grit*0.5);
    } else if (vFinish78==6.0) {
      // Keep the background restrained so the street network stays legible.
      surface*=1.0+0.20*variation+0.17*grit+0.08*flecks;
    } else {
      // Footpaths do not imply paving. Keep unsealed paths coarser.
      surface*=1.0+0.17*variation+0.23*grit+(vFinish78==5.0?0.28:0.10)*flecks;
    }
    // Uniform weather and flat material IDs keep derivative evaluation valid.
    if (uWet>0.0 && (vFinish78==1.0 || vFinish78==2.0 || vFinish78==4.0))
      surface=rain78(surface,world,variation,grit,flecks,joint);
    else surface+=wet*vec3(0.25,0.43,0.48);
  }
  return mix(original,surface,nearby);
}
`;

  function inspect(vertices) {
    const mask = masks.get(vertices);
    if (!mask) return null;
    const counts = {untouched:0, wall:0, road:0, paved:0, foot:0, walk:0, unsealed:0, base:0, green:0};
    const labels = ['untouched', 'road', 'paved', 'foot', 'walk', 'unsealed', 'base', 'green'];
    for (const code of mask.bytes) counts[code>=8?'wall':labels[code]]++;
    return {counts, origin:[mask.x,mask.z], bytes:mask.bytes.byteLength};
  }

  const api = Object.freeze({wall, ground, finish, discard:z=>pending.delete(z), compose,
    init, upload, drawStatic, fragment, inspect});
  root.__SOMA_CAMPAIGN_MATERIALS78__ = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
