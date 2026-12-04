/* The Conify icon as a solid object, drawn by one small WebGL shader (no libraries). It stands
   still; the pointer only moves the lights across it. Runs on every .l3d on the page;
   data-ring="0" leaves out the dark gradient ring around it. */
[].forEach.call(document.querySelectorAll('.l3d'),function(box){
  var ringOn=box.getAttribute('data-ring')!=='0';
  var view=ringOn?2.06:1.26,maxPx=ringOn?1000:960;
  var cv=box.querySelector('canvas');
  var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  function fail(){box.classList.add('no-gl')}
  if(!gl)return fail();

  var vs='attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
  var fs=[
  'precision highp float;varying vec2 v;uniform vec2 m;uniform float px;uniform float outer;',
  // one ring: radii ri..ro, half depth h, edge rounding r
  'float ring(vec3 p,float ri,float ro,float h,float r){',
  ' vec2 q=vec2(length(p.xy)-(ri+ro)*.5,p.z);vec2 d=abs(q)-vec2((ro-ri)*.5,h)+r;',
  ' return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}',
  // proportions measured from the logo file: 1 : .552 : .288 (the white ring is left open)
  'vec2 map(vec3 p){',
  ' vec2 a=vec2(ring(p,.553,1.,.17,.085),1.);',
  ' float y=ring(p-vec3(0,0,.035),-.287,.287,.17,.12);if(y<a.x)a=vec2(y,3.);',
  ' if(outer>.5){float o=ring(p+vec3(0,0,.2),1.27,1.86,.1,.1);if(o<a.x)a=vec2(o,4.);}',   // the dark ring around it
  ' return a;}',
  'vec3 normal(vec3 p){vec2 e=vec2(.002,-.002);return normalize(',
  ' e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}',
  // the room being reflected: diagonal light strips that shift with the pointer
  'float strip(float u,float c,float w){return exp(-pow((u-c)/w,2.));}',
  'vec3 env(vec3 r){',
  ' float u=r.x*.766+r.y*.643+m.x*.95-m.y*.7;',
  ' vec3 c=mix(vec3(.004,.005,.012),vec3(.05,.058,.11),smoothstep(-.4,.9,r.y));',
  ' c+=vec3(1.,.98,.95)*strip(u,.34,.075)*1.15;',
  ' c+=vec3(.99,.75,.04)*strip(u,-.12,.13)*.75;',
  ' c+=vec3(.95,.47,.22)*strip(u,-.55,.08)*.8;',
  ' c+=vec3(.49,.53,1.)*strip(u,.78,.12)*.9;',
  ' return c;}',
  'mat3 rot(vec2 t){float a=cos(t.x),b=sin(t.x),c=cos(t.y),d=sin(t.y);',
  ' return mat3(a,0,-b, 0,1,0, b,0,a)*mat3(1,0,0, 0,c,d, 0,-d,c);}',
  'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
  'void main(){',
  ' mat3 R=rot(vec2(.17,-.09));',                       // fixed angle: the object never moves
  ' vec3 wo=vec3(0,0,4.2),wd=normalize(vec3(v*(outer>.5?2.06:1.26),-4.2));',
  ' vec3 ro=wo*R,rd=wd*R;',                             // world -> object
  ' float b=dot(ro,rd),h=b*b-dot(ro,ro)+(outer>.5?3.7:1.1);if(h<0.){gl_FragColor=vec4(0);return;}',
  ' float t=-b-sqrt(h),end=-b+sqrt(h),best=1e3,bt=t;bool hit=false;',
  ' for(int i=0;i<90;i++){float d=map(ro+rd*t).x;if(d/t<best){best=d/t;bt=t;}',
  '  if(d<.0006){hit=true;bt=t;break;}t+=d;if(t>end)break;}',
  ' float a=hit?1.:1.-smoothstep(0.,px,best);if(a<=0.){gl_FragColor=vec4(0);return;}',
  ' vec3 p=ro+rd*bt;float id=map(p).y;vec3 n=normal(p);',
  // slight dome on the faces, so reflections travel instead of switching on and off
  ' n=normalize(n+vec3(p.xy*(id>3.5?.12:.42),0.)*abs(n.z));',
  ' vec3 N=R*n,V=-wd,P=R*p;',
  // one lamp that hovers where the pointer is
  ' vec3 L=normalize(vec3(m.x*2.6,-m.y*2.6,1.25)-P);',
  ' float nv=clamp(dot(N,V),0.,1.),diff=clamp(dot(N,L),0.,1.),fr=pow(1.-nv,3.);',
  ' vec3 rf=reflect(-V,N);float rl=clamp(dot(rf,L),0.,1.);',
  ' float near=exp(-dot(P.xy-vec2(m.x,-m.y)*1.5,P.xy-vec2(m.x,-m.y)*1.5)*.9);',  // pool of light
  ' vec3 col;',
  ' if(id<3.5){',
  '  vec3 base=id<1.5?vec3(.11,.145,.30):vec3(.93,.69,.035);',
  '  float gloss=id<1.5?.85:.22;',
  '  col=base*(id<1.5?.22+.45*diff+.55*near:.46+.36*diff+.22*near);',
  '  col+=env(rf)*(.20+.8*fr)*gloss;',
  '  col+=vec3(.92,.94,1.)*(pow(rl,60.)*.6+pow(rl,9.)*.10)*(id<1.5?1.:.45);',
  '  col+=vec3(.40,.48,1.)*fr*(id<1.5?.34:.05);',
  '  col*=mix(.7,1.,smoothstep(.0,.045,map(p+n*.06).x));',
  ' }else{',
  // dark ring: black glass with a gradient that gathers on the side facing the pointer
  '  float rad=length(p.xy),k=clamp((rad-1.27)/.59,0.,1.);',
  '  vec2 dir=p.xy/rad,ld=normalize(vec2(m.x,-m.y)+vec2(-.28,.34));',
  '  float face=pow(clamp(dot(dir,ld)*.5+.5,0.,1.),3.),back=pow(clamp(-dot(dir,ld)*.5+.5,0.,1.),5.);',
  '  float band=exp(-pow((k-.16)/.26,2.));',
  '  vec3 warm=mix(vec3(.99,.75,.04),vec3(.95,.40,.18),smoothstep(-.7,.8,dir.x*.8-dir.y*.6));',
  '  col=mix(vec3(.050,.058,.105),vec3(.012,.014,.026),k);',
  '  col+=warm*face*band*1.05+vec3(.30,.34,.85)*back*band*.3;',
  '  col+=env(rf)*(.05+.5*fr)*.45+vec3(1.)*pow(rl,40.)*.22;',
  '  col+=(hash(gl_FragCoord.xy)-.5)*.07*(face+back*.5+.15);',          // grain
  '  a*=(1.-smoothstep(.45,1.,k))*mix(.62,1.,face);',                   // dissolves outwards
  ' }',
  // two sides: away from the pointer falls into black, towards it lights up
  '  vec2 sd=normalize(vec2(m.x,-m.y)+vec2(-.28,.34));',
  '  float side=smoothstep(-1.05,1.05,dot(P.xy,sd));',
  '  col*=mix(id>2.5&&id<3.5?.75:.10,1.55,side*side*(1.6-.6*side));',
  '  col+=(id<1.5?vec3(.16,.22,.46):id<2.5?vec3(0.):id<3.5?vec3(.20,.15,.02):vec3(0.))*pow(side,3.)*diff;',
  ' col=clamp(col,0.,1.);',
  ' gl_FragColor=vec4(col*a,a);}'].join('\n');

  function sh(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn('logo3d',gl.getShaderInfoLog(s));return null}return s}
  var v=sh(gl.VERTEX_SHADER,vs),f=sh(gl.FRAGMENT_SHADER,fs);if(!v||!f)return fail();
  var pr=gl.createProgram();gl.attachShader(pr,v);gl.attachShader(pr,f);gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return fail();
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  var um=gl.getUniformLocation(pr,'m'),up=gl.getUniformLocation(pr,'px');
  gl.uniform1f(gl.getUniformLocation(pr,'outer'),ringOn?1:0);
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();fail()});

  var still=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]qa\b/.test(location.search);
  var drift=matchMedia('(hover: none)').matches;      // no mouse: the light wanders slowly by itself
  var target={x:-.35,y:-.45},now={x:-.35,y:-.45},visible=true,raf=0;
  function size(){var d=Math.min(window.devicePixelRatio||1,1.6),w=Math.min(maxPx,Math.round(cv.clientWidth*d));
    if(w&&cv.width!==w){cv.width=cv.height=w;gl.viewport(0,0,w,w)}}
  function draw(){
    size();if(!cv.width)return;
    gl.uniform2f(um,now.x,now.y);
    gl.uniform1f(up,view*.5/cv.width);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function frame(ms){
    raf=0;
    if(drift){var s=ms/1000;target.x=Math.sin(s*.5)*.75;target.y=Math.cos(s*.37)*.55-.1}
    now.x+=(target.x-now.x)*.08;now.y+=(target.y-now.y)*.08;
    draw();
    // only keep drawing while the light is still travelling
    if(drift||Math.abs(target.x-now.x)+Math.abs(target.y-now.y)>.003)run();
  }
  function run(){if(!still&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
  if(!still)now={x:-1,y:-.2};                          // opening sweep of light
  draw();
  addEventListener('resize',draw);
  if(still)return;
  addEventListener('pointermove',function(e){
    if(e.pointerType==='touch')return;
    var r=box.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    target.x=Math.max(-1,Math.min(1,(e.clientX-cx)/(innerWidth*.45)));
    target.y=Math.max(-1,Math.min(1,(e.clientY-cy)/(innerHeight*.55)));
    run();
  },{passive:true});
  document.addEventListener('visibilitychange',run);
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){visible=e[0].isIntersecting;run()}).observe(box);
  run();
});
