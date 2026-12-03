/* Pearl: the full-page field for hectortayl.org.
   A fluid swirl shader (descended from the PROZ shader-lab engine), set to the
   "5-MeO" preset: near-white, slowly breathing, with thin-film and prism edges.
   Artwork, not a model of neural activity. Move the cursor to stir it. */
(() => {
  'use strict';
  const canvas = document.querySelector('#pearl');
  const root = document.documentElement;
  if (!canvas) return;
  const options = new URLSearchParams(window.location.search);
  if (options.has('fallback')) return;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  gl.getExtension('OES_standard_derivatives');

  const PRESET = {
    points: 5, force: 2.2, rotation: 3.4, swirlFreq: 10, speed: 0.28, zoom: 1,
    strength: 0.38, ambient: 0.5, offset: 1.3, radius: 1, normalScale: 0.01,
    specLow: 0.92, specHigh: 1.05, cycleSpeed: 0, cycleAmount: 0, gain: 1, gamma: 1.4,
    contrast: 1, brightness: 0, posterize: 32, posterizeMix: 0, grain: 0.012,
    warp: 0, warpScale: 2, kaleido: 0, film: 0.5, filmScale: 2, iso: 0, isoWidth: 1.2, isoMix: 0,
    aberr: 0.0012, breath: 0.35, dither: 0, halftone: 0,
    c1: '#ff9ec4', c2: '#7fe6d2', c3: '#b59bff', bg: '#ffffff', isoColor: '#202321',
  };

  const vertexSource = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fragmentSource = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform float uRampOn,uLo,uHi,uBands,uStops;
uniform vec2 iResolution;uniform float iTime;
uniform float uPoints,uForce,uRotation,uSwirlFreq,uSpeed,uStrength,uAmbient,uOffset,uRadius,uNormalScale,uSpecLow,uSpecHigh,uZoom,uCycleSpeed,uCycleAmount,uGain,uGamma,uContrast,uBrightness,uPosterize,uPosterizeMix,uGrain;
uniform vec3 uColor1,uColor2,uColor3,uBase;
uniform vec3 uR0,uR1,uR2,uR3,uR4;
uniform float uWarp,uWarpScale,uKaleido,uFilm,uFilmScale,uIso,uIsoWidth,uIsoMix,uAberr,uBreath,uDither,uHalftone,uMouseAmt;
uniform vec2 uMouse;uniform vec3 uIsoColor;
float n21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(n21(i),n21(i+vec2(1,0)),f.x),mix(n21(i+vec2(0,1)),n21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
vec3 dl(vec2 uv,vec3 n,vec3 pos,vec3 col){vec3 d=pos-vec3(uv,0.);return col*dot(n,normalize(d))/length(d);}
vec2 swirlAt(vec2 uv,vec2 p,float n,float amt,inout float af,inout vec2 ar){
 float tm=iTime*.05*uSpeed;
 vec2 d=uv-p;float dis=length(d);float w=cos(dis*uSwirlFreq+iTime*.2*uSpeed);
 float f=smoothstep(0.,1.,exp(dis*-uForce)*(w*.5+.5));
 vec2 r=d*rot(f*sin(tm+n*624.8)*uRotation*amt);af+=f;ar+=r*f;return r+p;}
vec3 cyc(vec3 a,vec3 b,float ph){return mix(a,b,.5+.5*sin(ph));}
vec2 kaleido(vec2 uv){
 if(uKaleido<1.5)return uv;
 vec2 c=uv-.5;float a=atan(c.y,c.x),r=length(c);float seg=6.28318/uKaleido;
 a=mod(a,seg);a=abs(a-seg*.5);return .5+r*vec2(cos(a),sin(a));}
vec3 field(vec2 uv,out float lum,out float flow,out vec3 nrm){
 if(uWarp>0.){float t=iTime*.03*uSpeed;
  vec2 q=vec2(fbm(uv*uWarpScale+t),fbm(uv*uWarpScale+vec2(5.2,1.3)-t));
  uv+=uWarp*(q-.5);}
 float af=0.;vec2 ar=vec2(0.);vec2 sv=uv;float tm=iTime*.05*uSpeed;
 for(int i=0;i<20;i++){if(float(i)>=uPoints)break;
  float n=n21(vec2(fract(float(i+1)*123.45)));
  vec2 p=vec2(.5)+vec2(cos(tm+n*423.1),sin(tm+n*254.3)*.5);
  sv=swirlAt(sv,p,n,1.,af,ar);}
 if(uMouseAmt>0.)sv=swirlAt(sv,uMouse,.37,uMouseAmt,af,ar);
 vec3 n=normalize(vec3(ar,max(1e-4,af*uNormalScale)));nrm=n;flow=af;
 float lt=iTime*.1*uSpeed;vec3 pos=vec3(.5,.5,1.);
 float cps=lt*6.283*max(.001,uCycleSpeed);
 vec3 c1=mix(uColor1,cyc(uColor1,uColor2,cps),uCycleAmount);
 vec3 c2=mix(uColor2,cyc(uColor2,uColor3,cps+1.7),uCycleAmount);
 vec3 c3=mix(uColor3,cyc(uColor3,uColor1,cps+3.4),uCycleAmount);
 vec3 l=dl(uv,n,vec3(pos.x+cos(lt)*uRadius,pos.y+sin(lt)*uRadius,1.),c1*uStrength)
  +dl(uv,n,vec3(pos.x+cos(lt+uOffset)*uRadius,pos.y+sin(lt+uOffset)*uRadius,1.),c2*uStrength)
  +dl(uv,n,vec3(pos.x+cos(lt+2.*uOffset)*uRadius,pos.y+sin(lt+2.*uOffset)*uRadius,1.),c3*uStrength)
  +uBase*uAmbient;
 vec3 light=l+smoothstep(uSpecLow,uSpecHigh,l);
 vec3 col=sin(light*3.14159265)*uGain;
 if(uBreath>0.){float pulse=.5+.5*sin(iTime*.21);col=mix(col,vec3(1.),uBreath*.55*smoothstep(.2,1.,pulse));}
 col=pow(max(col,vec3(0.)),vec3(1./max(.001,uGamma)));
 col=(col-.5)*uContrast+.5+uBrightness;
 if(uFilm>0.){float th=n.z*uFilmScale+af*.35+iTime*.01;
  vec3 film=.5+.5*cos(6.28318*(th+vec3(0.,.33,.67)));
  float edge=1.-n.z;col=mix(col,col+(film-.5)*.55,uFilm*smoothstep(0.,.6,edge+.15));}
 lum=dot(clamp(col,0.,1.),vec3(.299,.587,.114));
 return col;}
vec3 rampOf(float l){
 float x=l*(uStops-1.);vec3 r=mix(uR0,uR1,clamp(x,0.,1.));r=mix(r,uR2,clamp(x-1.,0.,1.));
 if(uStops>3.5)r=mix(r,uR3,clamp(x-2.,0.,1.));if(uStops>4.5)r=mix(r,uR4,clamp(x-3.,0.,1.));return r;}
float b2(vec2 v){return 2.*v.x+3.*v.y-4.*v.x*v.y;}
float bayer(vec2 p){vec2 q=mod(floor(p),4.);return(4.*b2(mod(q,2.))+b2(floor(q/2.)))/16.;}
void main(){
 float R=iResolution.x/iResolution.y;
 vec2 uv=(gl_FragCoord.xy/iResolution.xy-.5)*vec2(R,1.)/max(.001,uZoom)+.5;
 uv=kaleido(uv);
 float lum,flow;vec3 nrm;
 vec3 col=field(uv,lum,flow,nrm);
 if(uAberr>0.){float l2,f2;vec3 n2;vec2 o=vec2(uAberr,uAberr*.4);
  col.r=field(uv+o,l2,f2,n2).r;col.b=field(uv-o,l2,f2,n2).b;}
 float st=max(1.,uPosterize);col=mix(col,floor(max(col,vec3(0.))*st)/st,uPosterizeMix);
 if(uRampOn>.5){
  float l=clamp((lum-uLo)/max(.001,uHi-uLo),0.,1.);
  if(uBands>.5){float d=uDither>0.?(bayer(gl_FragCoord.xy/max(1.,uDither))-.5):0.;
   l=clamp(floor(l*uBands+d),0.,uBands-1.)/max(1.,uBands-1.);}
  col=rampOf(l);
  if(uHalftone>0.){vec2 g=gl_FragCoord.xy*rot(.6)/uHalftone;vec2 f=fract(g)-.5;
   float dotR=mix(.12,.52,sqrt(1.-l));float dt=1.-smoothstep(dotR-.06,dotR+.06,length(f));
   col=mix(vec3(.98,.976,.96),col,dt);}
 }
 if(uIso>0.){float s=lum*uIso;float fw=fwidth(s);
  float line=1.-smoothstep(fw*uIsoWidth*.5,fw*uIsoWidth,min(fract(s),1.-fract(s)));
  col=mix(col,uIsoColor,line*uIsoMix);}
 col+=(n21(uv*iResolution.xy+iTime*37.)-.5)*uGrain;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}
`;

  function compile(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
    console.warn('Pearl shader:', gl.getShaderInfoLog(s));
    return null;
  }
  const vs = compile(gl.VERTEX_SHADER, vertexSource);
  const fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('Pearl program:', gl.getProgramInfoLog(program)); return; }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);

  const loc = name => gl.getUniformLocation(program, name);
  const hex = h => { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
  const P = PRESET;
  const floats = ['points','force','rotation','swirlFreq','speed','zoom','strength','ambient','offset','radius','normalScale','specLow','specHigh','cycleSpeed','cycleAmount','gain','gamma','contrast','brightness','posterize','posterizeMix','grain','warp','warpScale','kaleido','film','filmScale','iso','isoWidth','isoMix','aberr','breath','dither','halftone'];
  floats.forEach(k => { const l = loc('u' + k[0].toUpperCase() + k.slice(1)); if (l) gl.uniform1f(l, P[k]); });
  gl.uniform3fv(loc('uColor1'), hex(P.c1)); gl.uniform3fv(loc('uColor2'), hex(P.c2));
  gl.uniform3fv(loc('uColor3'), hex(P.c3)); gl.uniform3fv(loc('uBase'), hex(P.bg));
  gl.uniform3fv(loc('uIsoColor'), hex(P.isoColor));
  gl.uniform1f(loc('uRampOn'), 0);
  const uRes = loc('iResolution'), uTime = loc('iTime'), uMouse = loc('uMouse'), uMouseAmt = loc('uMouseAmt');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotion.matches || options.has('still');
  let visible = true, lost = false, frame = 0, previous = 0, elapsed = 20;
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, amt: 0, target: 0 };

  const KEY = 'hectortayl-colours';
  let off = false;
  try { off = localStorage.getItem(KEY) === 'off'; } catch (e) { /* storage unavailable */ }
  function draw() {
    if (lost) return;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uMouseAmt, mouse.amt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // With colours off the field keeps running at a tiny size and paints into the switches.
  const swatches = [];
  function collectSwatches() {
    swatches.length = 0;
    document.querySelectorAll('.swatch-live').forEach(c => {
      const ctx = c.getContext('2d');
      if (ctx) swatches.push({ c, ctx });
    });
  }
  function drawSwatches() {
    draw();
    const sw = canvas.width, sh = canvas.height;
    swatches.forEach(({ c, ctx }) => {
      const r = c.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      // Cover-fit: crop the field to the switch's shape.
      const scale = Math.max(w / sw, h / sh);
      const cw = w / scale, ch = h / scale;
      ctx.drawImage(canvas, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
    });
  }
  function resize() {
    if (off) {
      canvas.width = 240; canvas.height = 120;
      gl.viewport(0, 0, canvas.width, canvas.height);
      drawSwatches();
      return;
    }
    const b = { width: window.innerWidth, height: window.innerHeight };
    // Bound GPU work: the prism pass samples the field three times.
    const scale = Math.min(window.devicePixelRatio || 1, 1.25, 1200 / b.width, 900 / b.height);
    canvas.width = Math.max(1, Math.round(b.width * scale));
    canvas.height = Math.max(1, Math.round(b.height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }
  function animate(ts) {
    frame = 0;
    if (paused || !visible || document.hidden || lost) return;
    if (!previous) previous = ts;
    const dt = ts - previous;
    if (dt >= 1000 / 30) {
      elapsed += Math.min(dt / 1000, 0.1);
      previous = ts;
      // Ease slowly toward the cursor so the field drifts rather than jitters.
      mouse.amt += (mouse.target - mouse.amt) * 0.015;
      mouse.x += (mouse.tx - mouse.x) * 0.03;
      mouse.y += (mouse.ty - mouse.y) * 0.03;
      if (off) drawSwatches(); else draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame); frame = 0; previous = 0;
    canvas.dataset.motion = paused ? 'paused' : (visible && !document.hidden ? 'playing' : 'suspended');
    if (!paused && visible && !document.hidden && !lost) frame = requestAnimationFrame(animate);
  }
  // Colour switch: every [data-toggle-colours] button turns the field on or off; the choice is remembered.
  function applyColours() {
    root.classList.toggle('colours-off', off);
    document.querySelectorAll('[data-toggle-colours]').forEach(b => {
      const label = b.querySelector('.swatch-label') || b;
      label.textContent = off ? b.dataset.off : b.dataset.on;
      b.setAttribute('aria-pressed', String(off));
    });
    document.querySelectorAll('[data-colour-text]').forEach(t => { t.textContent = off ? t.dataset.off : t.dataset.on; });
    if (off) mouse.target = 0;
    paused = reducedMotion.matches || options.has('still');
    resize();
    sync();
  }
  document.querySelectorAll('[data-toggle-colours]').forEach(b => b.addEventListener('click', () => {
    off = !off;
    try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch (e) { /* storage unavailable */ }
    applyColours();
  }));
  reducedMotion.addEventListener('change', e => { paused = e.matches; sync(); });
  window.addEventListener('pointermove', e => {
    if (paused || off || e.pointerType !== 'mouse') return;
    const b = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    mouse.tx = ((e.clientX - b.left) / b.width - 0.5) * (b.width / b.height) + 0.5;
    mouse.ty = 1 - (e.clientY - b.top) / b.height;
    mouse.target = 0.35;
  });
  document.addEventListener('pointerleave', () => { mouse.target = 0; });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(frame); root.classList.remove('is-live'); });

  collectSwatches();
  root.classList.add('is-live');
  applyColours();
})();
