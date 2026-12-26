// The PROZ homepage light field, retuned for Hector's site.
// Reuse the initial frame for reduced motion and when WebGL is unavailable.
(() => {
  'use strict';
  const plate = document.querySelector('.plate');
  const host = plate.parentElement;
  const open = plate.querySelector('.artwork');
  const motion = plate.querySelector('.motion');
  const canvas = plate.querySelector('canvas');
  const dialog = document.querySelector('#field-view');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const preset = {
  "Points": 6,
  "Force": 1.98,
  "Rotation": 4.35,
  "SwirlFreq": 11.2,
  "Speed": 0.63,
  "Strength": 0.6,
  "Ambient": 0.5,
  "Offset": 1.46,
  "Radius": 0.98,
  "NormalScale": 0.015,
  "SpecLow": 0.89,
  "SpecHigh": 0.99,
  "Zoom": 0.87,
  "Gain": 1,
  "Gamma": 1.07,
  "Color1": [
    1,
    0.09,
    0.02
  ],
  "Color2": [
    0.13,
    1,
    0.01
  ],
  "Color3": [
    0.2,
    0.08,
    0.99
  ],
  "Base": [
    1,
    1,
    1
  ]
};
  const fragment = `precision highp float;

uniform vec2 iResolution;
uniform float iTime;
uniform vec2 uPointer;
uniform float uPoints;
uniform float uForce;
uniform float uRotation;
uniform float uSwirlFreq;
uniform float uSpeed;
uniform float uStrength;
uniform float uAmbient;
uniform float uOffset;
uniform float uRadius;
uniform float uNormalScale;
uniform float uSpecLow;
uniform float uSpecHigh;
uniform float uZoom;
uniform float uGain;
uniform float uGamma;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec3 uBase;

#define PI 3.14159265358979323846
#define RATIO iResolution.x / iResolution.y
#define MAX_POINTS 8

float seedAt(int index) {
  if (index == 0) return 0.1221471;
  if (index == 1) return 0.4770875;
  if (index == 2) return 0.3029344;
  if (index == 3) return 0.391642;
  if (index == 4) return 0.2525384;
  if (index == 5) return 0.7485296;
  if (index == 6) return 0.6616395;
  if (index == 7) return 0.633788;
  return 0.5;
}

mat2 rotate(float angle) {
  float sine = sin(angle);
  float cosine = cos(angle);
  return mat2(cosine, -sine, sine, cosine);
}

vec3 diffuseLight(vec2 uv, vec3 normals, vec3 position, vec3 color) {
  vec3 difference = position - vec3(uv, 0.0);
  vec3 direction = normalize(difference);
  float intensity = 1.0 / length(difference);
  float diffuse = dot(normals, direction) * intensity;
  return color * diffuse;
}

vec2 swirl(vec2 uv, float seed, inout float forceTotal, inout vec2 rotationTotal) {
  float time = iTime * 0.05 * uSpeed;
  float noise = seed;
  vec2 point = vec2(0.5) + vec2(
    cos(time + noise * 423.1),
    sin(time + noise * 254.3) * 0.5
  );
  vec2 difference = uv - point;
  float distanceFromPoint = length(difference);
  float wave = cos(distanceFromPoint * uSwirlFreq + iTime * 0.2 * uSpeed);
  float force = smoothstep(
    0.0,
    1.0,
    exp(distanceFromPoint * -uForce) * (wave * 0.5 + 0.5)
  );
  float swirlAmount = force * sin(time + noise * 624.8) * uRotation;
  vec2 rotatedDifference = difference * rotate(swirlAmount);
  forceTotal += force;
  rotationTotal += rotatedDifference * force;
  return rotatedDifference + point;
}

vec3 movingLights(vec2 uv, vec3 normals) {
  float time = iTime * 0.1 * uSpeed;
  vec3 origin = vec3(0.5, 0.5, 1.0);
  float secondOffset = uOffset;
  float thirdOffset = 2.0 * uOffset;
  vec3 firstPosition = vec3(origin.x + cos(time) * uRadius, origin.y + sin(time) * uRadius, origin.z);
  vec3 secondPosition = vec3(origin.x + cos(time + secondOffset) * uRadius, origin.y + sin(time + secondOffset) * uRadius, origin.z);
  vec3 thirdPosition = vec3(origin.x + cos(time + thirdOffset) * uRadius, origin.y + sin(time + thirdOffset) * uRadius, origin.z);
  vec3 firstLight = diffuseLight(uv, normals, firstPosition, uColor1 * uStrength);
  vec3 secondLight = diffuseLight(uv, normals, secondPosition, uColor2 * uStrength);
  vec3 thirdLight = diffuseLight(uv, normals, thirdPosition, uColor3 * uStrength);
  return firstLight + secondLight + thirdLight + (uBase * uAmbient);
}

void mainImage(out vec4 fragmentColor, in vec2 fragmentCoordinate) {
  vec2 uv = (fragmentCoordinate / iResolution.xy - 0.5) * vec2(RATIO, 1.0);
  uv = uv / max(0.001, uZoom) + 0.5;
  uv += (uPointer - 0.5) * 0.032;

  float forceTotal = 0.0;
  vec2 rotationTotal = vec2(0.0);
  vec2 swirledUv = uv;

  for (int index = 0; index < MAX_POINTS; index++) {
    if (float(index) >= uPoints) break;
    float seed = seedAt(index);
    swirledUv = swirl(swirledUv, seed, forceTotal, rotationTotal);
  }

  vec3 normal = normalize(vec3(rotationTotal, max(0.0001, forceTotal * uNormalScale)));
  vec3 diffuse = movingLights(uv, normal);
  vec3 specular = smoothstep(uSpecLow, uSpecHigh, diffuse);
  vec3 light = diffuse + specular;
  vec3 color = light + sin(light * PI) - light;
  color *= uGain;
  color = pow(max(color, vec3(0.0)), vec3(1.0 / max(0.001, uGamma)));
  fragmentColor = vec4(color, 1.0);
}

void main() {
  mainImage(gl_FragColor, gl_FragCoord.xy);
}
`;
  let gl, program, timeLoc, pointerLoc, sizeLoc;
  let playing = !preference.matches, visible = true, ready = false;
  let frame = 0, previous = 0, time = 0, x=.5, y=.5, tx=.5, ty=.5;

  open.onclick = () => {
    if (dialog.open) return dialog.close();
    dialog.append(plate);
    open.setAttribute('aria-label','Close full-screen artwork');
    dialog.showModal();
    fit();
  };
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclose = () => {
    host.append(plate);
    open.setAttribute('aria-label','View moving colours full screen');
    fit();
    open.focus({preventScroll:true});
  };
  function compile(kind, code) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  function init() {
    try {
      gl = canvas.getContext('webgl', {alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
      if (!gl) return;
      program = gl.createProgram();
      compile(gl.VERTEX_SHADER, 'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}');
      compile(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const pos=gl.getAttribLocation(program,'pos');
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
      const loc = key => gl.getUniformLocation(program,key);
      for (const [key,value] of Object.entries(preset)) {
        if (Array.isArray(value)) gl.uniform3fv(loc('u'+key),value);
        else gl.uniform1f(loc('u'+key),value);
      }
      timeLoc=loc('iTime');pointerLoc=loc('uPointer');sizeLoc=loc('iResolution');
      ready=true;
      fit();
      canvas.style.opacity='1';
      motion.hidden=false;
      sync();
    } catch (e) {
      fallback();
      console.warn('Using the still artwork.', e);
    }
  }
  function fallback() {
    ready=false;
    cancelAnimationFrame(frame);
    canvas.style.opacity='0';
    motion.hidden=true;
  }
  function draw() {
    gl.uniform1f(timeLoc,time);
    gl.uniform2f(pointerLoc,x,y);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function fit() {
    if (!ready) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const scale=Math.min(devicePixelRatio || 1,2,Math.sqrt(1650000/(w*h)));
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(sizeLoc,canvas.width,canvas.height);
    draw();
  }
  function tick(now) {
    if (!previous || now-previous>=32) {
      if (previous) time+=Math.min(0.08,(now-previous)/1000);
      previous=now;
      x+=(tx-x)*.09; y+=(ty-y)*.09;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous=0;
    motion.setAttribute('aria-label', playing?'Pause animation':'Play animation');
    motion.querySelector('path').setAttribute('d',playing?'M8 5v10M12 5v10':'M7 5L14 10L7 15Z');
    if (ready && playing && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  open.onpointermove = event => {
    if (!playing) return;
    const rect=open.getBoundingClientRect();
    tx=(event.clientX-rect.left)/rect.width;
    ty=1-(event.clientY-rect.top)/rect.height;
  };
  open.onpointerleave=()=>{tx=ty=.5};
  motion.onclick=()=>{playing=!playing;sync()};
  preference.onchange=e=>{playing=!e.matches;sync()};
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  canvas.addEventListener('webglcontextrestored',init);
  new ResizeObserver(fit).observe(open);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
  init();
})();
