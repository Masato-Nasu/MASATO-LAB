// A single offscreen WebGL renderer shades both door leaves together so the
// reflected cabin lights travel continuously across the centre seam.
const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * .5 + .5;
  gl_Position = vec4(position, 0., 1.);
}`;

const fragment = `
precision mediump float;
varying vec2 uv;
uniform vec2 look;
uniform float opening;
uniform float variant;
uniform vec3 tint;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  float side = step(.5, uv.x) * 2. - 1.;
  vec2 p = vec2((uv.x - .5) * 1.6 + .79 * opening * side, (uv.y - .5) * 2.12);
  vec2 grainUV = vec2(floor(uv.x * 8.),floor(uv.y * 255.));
  float grain = hash(grainUV + variant);
  vec3 eye = normalize(vec3(look.x * .24 - p.x, look.y * .22 + .36 - p.y, 1.9));
  vec3 normal = normalize(vec3(.003 * (grain - .5), .011 * (grain - .5), 1.));
  vec3 r = reflect(-eye, normal);
  vec2 env = r.xy / max(r.z, .1);
  float warmCeiling = smoothstep(-.55, .15, env.y);
  float spill = exp(-4.8 * abs(env.x + .42));
  float sideLight = exp(-14. * abs(env.x - .38)) * (.52 + .48 * warmCeiling);
  float overhead = exp(-10. * abs(env.y - .46)) * exp(-1.6 * abs(env.x));
  float darkStrip = exp(-11. * abs(env.x + .21));
  float value = .26 + .13 * warmCeiling + .18 * spill + .21 * sideLight
              + .17 * overhead - .095 * darkStrip;
  float bristle = (grain - .5) * .046 + (hash(floor(uv * 255.) + variant) - .5) * .018;
  gl_FragColor = vec4(clamp(tint * (value + bristle), 0., 1.), 1.);
}`;

let renderer;
function createRenderer() {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 256;
  const gl = surface.getContext('webgl', {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(['look','opening','variant','tint'].map(
    name => [name, gl.getUniformLocation(program, name)]
  ));
  return {surface, gl, uniforms};
}

export function attachMaterials(cabin, seed) {
  const leaves = [...cabin.element.querySelectorAll('.ec-door[data-end="front"]')].slice(0, 2);
  const fallback = {update() {}, dispose() {}};
  if (!leaves.length) return fallback;
  if (renderer === undefined) renderer = createRenderer();
  if (!renderer) return fallback;
  const {surface, gl, uniforms} = renderer;
  const panels = leaves.map(leaf => {
    const layer = document.createElement('canvas');
    layer.width = 128;
    layer.height = 256;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.4;border-radius:inherit;';
    leaf.prepend(layer);
    return {layer, context: layer.getContext('2d', {alpha: false})};
  });
  const metal = getComputedStyle(leaves[0]).getPropertyValue('--ec-metal').trim();
  const channels = /^#[a-f0-9]{6}$/i.test(metal) ? [1,3,5].map(i => parseInt(metal.slice(i, i+2), 16)) : [155,155,155];
  const tint = channels.map(v => .35 + v / 230);
  let prevYaw = Infinity, prevPitch = Infinity, prevOpening = Infinity, last = -Infinity;
  return {
    update(time, yaw = 0, pitch = 0, opening = 0) {
      if (time >= last && time - last < 1/20) return;
      if (Math.abs(yaw - prevYaw) + Math.abs(pitch - prevPitch) + Math.abs(opening - prevOpening) < .004) return;
      prevYaw = yaw; prevPitch = pitch; prevOpening = opening; last = time;
      if (gl.isContextLost()) {
        for (const {layer} of panels) layer.hidden = true;
        return;
      }
      gl.uniform2f(uniforms.look, Math.sin(yaw), Math.sin(pitch));
      gl.uniform1f(uniforms.opening, opening);
      gl.uniform1f(uniforms.variant, seed % 97);
      gl.uniform3fv(uniforms.tint, tint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      panels.forEach(({context}, i) => context?.drawImage(surface, i * 128, 0, 128, 256, 0, 0, 128, 256));
    },
    dispose() { panels.forEach(({layer}) => layer.remove()); }
  };
}
