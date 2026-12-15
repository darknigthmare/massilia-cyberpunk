// Renderer method. A single far-plane triangle, no texture, clock or geometry buffers.
// Reuse view rotation and field of view so the sky follows neither the HUD nor the car.
createSky78 = function () {
  const gl = this.gl;
  const program = gl.createProgram();
  const vertex = this.shader(gl.VERTEX_SHADER, `#version 300 es
    uniform mat4 view78;
    uniform vec2 lens78;
    out vec3 ray;
    void main() {
      vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
      ray = transpose(mat3(view78)) * vec3(p/lens78, -1.);
      gl_Position = vec4(p,1.,1.);
    }`);
  const fragment = this.shader(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    in vec3 ray;
    out vec4 colour;
    uniform vec3 haze78;
    uniform vec3 light78; // daylight, warm twilight and obscuration

    float hash(vec2 p) {
      vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
      a += dot(a,a.yzx + 33.33);
      return fract((a.x + a.y) * a.z);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
    }
    void main() {
      vec3 r = normalize(ray);
      float y = max(r.y,0.);
      float day = light78.x, dusk = light78.y, veil = light78.z;
      vec3 zenith = mix(vec3(.012,.036,.105),vec3(.09,.27,.54),day);
      vec3 horizon = mix(vec3(.25,.235,.355),vec3(.64,.775,.87),day);
      horizon = mix(horizon,vec3(.93,.43,.28),dusk*(.65+.35*r.x));
      vec3 sky = mix(horizon,zenith,smoothstep(.02,.84,sqrt(y)));
      vec2 plane = r.xz/(y+.18);
      vec2 uv = plane * vec2(1.7,3.8);
      float field = .57*noise(uv)+.29*noise(uv*2.07)+.14*noise(uv*4.21);
      float clouds = smoothstep(.47-.21*veil,.79,field);
      vec3 lit = mix(vec3(.21,.295,.46),vec3(.90,.92,.99),day);
      lit = mix(lit,vec3(1.,.55,.39),dusk);
      float night = (1.-day)*(1.-veil)*(1.-clouds);
      vec2 stars = r.xz/(1.+y)*370.;
      float seed = hash(floor(stars));
      float star = (1.-smoothstep(.0,.35,length(fract(stars)-.5))) * smoothstep(.992,1.,seed);
      float moon = distance(r,normalize(vec3(-.26,.46,1.)));
      sky += night*(vec3(.64,.81,1.)*(.25*exp(-moon*10.) + 1.-smoothstep(.021,.023,moon))
                    + star*.75*smoothstep(.1,.45,y));
      sky = mix(sky,lit,clouds*(.65-.48*veil));
      sky = mix(haze78,sky,(1.-veil*.86)*smoothstep(.0,.125,y));
      colour = vec4(sky,1.);
    }`);
  for (const shader of [vertex, fragment]) {
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const loc = name => gl.getUniformLocation(program, name);
  const view = loc('view78'), lens = loc('lens78'), haze = loc('haze78'), light = loc('light78');
  return (matrix, projection, weather, hour) => {
    const elevation = Math.cos((hour-13)*Math.PI/12);
    const daylight = Math.max(0, Math.min(1, elevation*3+.4));
    const twilight = Math.max(0, 1-Math.abs(elevation+.04)*3.2);
    const veil = Math.max(0, Math.min(1, (weather.fog-.004)*60 + (weather.rain || 0)*.46));
    gl.useProgram(program);
    gl.uniformMatrix4fv(view, false, matrix);
    gl.uniform2f(lens, projection[0], projection[5]);
    gl.uniform3fv(haze, weather.fogColor);
    gl.uniform3f(light, daylight, twilight, veil);
    // The renderer owns LESS and its regular program before/after this pass.
    // The only pixels passing at depth 1 already have the clear depth, 1.
    gl.depthFunc(gl.LEQUAL);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LESS);
    gl.useProgram(this.p);
  };
}
