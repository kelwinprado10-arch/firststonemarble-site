/* Draws a slab of stone with WebGL. `polish` goes from 0 (dull, scratched) to 1 (mirror).
   The stone itself is an illustration: the photos of real jobs are the ones in assets/. */
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const NOISE = `precision highp float;varying vec2 v;uniform vec2 res;uniform float dark,zoom;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float vein(vec2 p,float w){return pow(1.-abs(2.*fbm(p)-1.),w);}
vec2 rot(vec2 p,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*p;}`;
const BASE = NOISE + `
float scratch(vec2 p,float a,float d){vec2 q=rot(p,a);q.x+=sin(q.y*.7)*.35;float l=h(vec2(floor(q.x*d),floor(q.y*3.1+h(vec2(floor(q.x*d),3.))*9.)));float e=abs(fract(q.x*d)-.5);return step(.965,l)*smoothstep(.5,.0,e);}
void main(){vec2 p=v*res/min(res.x,res.y)*zoom;vec2 w=vec2(fbm(p*1.1+3.),fbm(p*1.1+17.));vec2 q=p+w*1.7;
 vec3 c;if(dark>.5){float cloud=fbm(q*1.4);c=mix(vec3(.035,.05,.06),vec3(.15,.19,.215),cloud*cloud*1.5);
  vec2 e=rot(p+w*.9,.7)*vec2(1.,.45);float br=n(p*7.)*.5+.5,thick=mix(.985,.93,smoothstep(.35,.75,fbm(p*1.3+2.)));float a=smoothstep(thick,thick+.03,vein(e*.7+4.,1.))*.8,b=smoothstep(.972,.995,vein(e*1.5+11.,1.))*.4,t=smoothstep(.975,1.,vein(e*3.4+2.,1.))*.14;c=mix(c,vec3(.74,.75,.74),clamp((a+b+t)*br*smoothstep(.3,.62,fbm(p*.7+9.)),0.,.85));}
 else{float cloud=fbm(q*1.7);c=mix(vec3(.74,.69,.61),vec3(.87,.83,.76),cloud*1.2);
  float a=vein(q*2.1+4.,30.),b=vein(q*4.7+21.,36.);c=mix(c,vec3(.52,.42,.31),clamp(a*.5+b*.34,0.,1.)*smoothstep(.25,.6,fbm(p*1.6+5.)));c+=.035*smoothstep(.78,.86,n(p*21.));}
 float s=scratch(p,.35,120.)+scratch(p+3.,-.7,95.)+scratch(p+8.,1.25,130.)*.8+scratch(p+5.,.05,150.)*.6;
 float stain=smoothstep(.52,.72,fbm(p*1.3+31.));gl_FragColor=vec4(c,clamp(s*.3+stain*.45+n(p*90.)*.14,0.,1.));}`;
const SHOW = NOISE + `uniform sampler2D base,mask;uniform float polish,useMask,calm;uniform vec2 light,size;
float box(float x,float r,float b){return smoothstep(r+b,r-b,abs(x));}
void main(){vec4 t=texture2D(base,v);float m=mix(polish,max(polish,texture2D(mask,vec2(v.x,1.-v.y)).r),useMask);m=clamp(m,0.,1.);float g=m*m*(3.-2.*m);
 vec3 grey=mix(vec3(.62,.585,.53),vec3(.36,.40,.42),dark);vec3 dull=mix(t.rgb,grey,mix(.5,.66,dark))+(t.a-.22)*mix(.16,.2,dark);
 vec3 pol=mix(t.rgb*t.rgb*1.12+t.rgb*.06,t.rgb*.96,dark);vec3 c=mix(dull,pol,g);
 vec2 a=v*res/min(res.x,res.y),L=light*res/min(res.x,res.y);vec2 q=a-L;q+=(vec2(n(a*5.),n(a*5.+7.))-.5)*mix(.09,.012,g);q.x+=q.y*.22;q/=size;
 float r=dot(q,q);vec3 lc=mix(vec3(1.,.985,.95),vec3(.86,.93,.96),dark);
 float glow=exp(-r*1.1)*mix(.05,.2,g)+exp(-r*7.)*g*g*mix(.17,.07,dark);
 c+=lc*glow*(1.-calm*smoothstep(.62,.2,v.x));
 gl_FragColor=vec4(c,1.);}`;

function Stone(canvas, { dark = false, zoom = 2, size = [.42, .42], calm = 0, mask = null } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const make = fs => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p;
  };
  let base, show;
  try { base = make(BASE); show = make(SHOW); } catch (e) { console.warn('Stone shader unavailable', e); return null; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; };
  const stoneTex = tex(), maskTex = tex(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const u = (p, n) => gl.getUniformLocation(p, n);
  let queued = false, maskDirty = !!mask;
  const s = {
    polish: 0, light: [.7, .55], size,
    resize() {
      const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.max(1, Math.round(canvas.clientWidth * d)), h = Math.max(1, Math.round(canvas.clientHeight * d));
      if (canvas.width === w && canvas.height === h && s.ready) return;
      canvas.width = w; canvas.height = h;
      gl.bindTexture(gl.TEXTURE_2D, stoneTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stoneTex, 0);
      gl.viewport(0, 0, w, h); gl.useProgram(base); gl.uniform2f(u(base, 'res'), w, h); gl.uniform1f(u(base, 'dark'), +dark); gl.uniform1f(u(base, 'zoom'), zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); s.ready = true; s.draw();
    },
    touchMask() { maskDirty = true; s.draw(); },
    draw() { if (!queued) { queued = true; requestAnimationFrame(render); } }
  };
  const loc = Object.fromEntries(['res', 'dark', 'polish', 'useMask', 'calm', 'light', 'size', 'base', 'mask'].map(k => [k, u(show, k)]));
  function render() {
    queued = false; if (!s.ready) return;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(show);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maskTex);
    if (mask && maskDirty) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask); maskDirty = false; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, stoneTex);
    gl.uniform1i(loc.base, 0); gl.uniform1i(loc.mask, 1); gl.uniform2f(loc.res, canvas.width, canvas.height); gl.uniform1f(loc.dark, +dark);
    gl.uniform1f(loc.polish, s.polish); gl.uniform1f(loc.useMask, mask ? 1 : 0); gl.uniform1f(loc.calm, calm); gl.uniform2f(loc.light, ...s.light); gl.uniform2f(loc.size, ...s.size);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  canvas.addEventListener('webglcontextlost', () => canvas.classList.add('lost'));
  s.resize();
  return s;
}
