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
  // One exact texel per stone. Wrap negative Lambert offsets as REPEAT
  // did at the texel centre of the same 256 by 256 field.
  float stone=texelFetch(uNoise78,ivec2(floor(uv))&ivec2(255),0).r-0.5;
  return visible*(0.12*stone-0.34*mortar+0.075*rim);
}

vec3 finish78(vec3 original,float wet,float nearby) {
  vec2 world=vPos.xz+uOrigin78;
  vec3 surface=vColor;
  if (vFinish78==8.0) {
    // Project along each wall, including oblique and split walls. Local
    // height places the mineral base course at the foot of the building.
    vec2 wall=vec2(dot(world,vec2(vNormal.z,-vNormal.x)),vPos.y);
    float wash=noise78(wall*1.65);
    float render=noise78(wall*48.0);
    float runoff=noise78(wall*vec2(7.3,0.81));
    float rise=vRise78;
    float aa=max(0.005,fwidth(rise));
    // Evaluate derivatives before branching on the interpolated height.
    // Above both the antialiased lip and the patina only the plaster remains.
    vec2 uv=vec2(wall.x/0.68,rise/0.26);
    vec2 width=fwidth(uv);
    float tint=1.0+0.14*wash+0.22*render+0.085*runoff;
    if (rise>max(1.25,0.825+aa)) return mix(original,surface*tint,nearby);
    float base=1.0-smoothstep(0.78-aa,0.78+aa,rise);
    float lip=1.0-smoothstep(0.008,0.025+aa,abs(rise-0.8));
    float patina=(1.0-smoothstep(0.04,1.25,rise))*max(0.0,runoff+0.25);
    float course=base>0.0?joints78(uv,width):0.0;
    surface*=tint-0.21*patina;
    surface*=mix(vec3(1.0),vec3(0.70,0.74,0.76)+course,base);
    surface+=lip*vec3(0.055,0.05,0.04);
  } else {
    float grit=noise78(world*67.0);
    float variation=noise78(world*1.18);
    float flecks=(vFinish78==2.0||vFinish78==4.0)?0.0:noise78(world*15.5);
    if (vFinish78==1.0) {
      // Restrained, cool aggregate on the dark road palette.
      surface*=1.0+0.34*variation+0.39*grit+0.15*flecks;
      surface+=vec3(0.036,0.041,0.045)*max(0.0,grit+flecks*0.45);
    } else if (vFinish78==2.0 || vFinish78==4.0) {
      vec2 size=vFinish78==2.0?vec2(0.32,0.18):vec2(0.72,0.48);
      surface*=1.0+joints78(world/size,fwidth(world/size))+0.12*variation+0.19*grit;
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
    surface+=wet*vec3(0.25,0.43,0.48);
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
