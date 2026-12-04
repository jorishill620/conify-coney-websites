/* The Conify icon as a solid object, drawn by one small WebGL shader (no libraries).
   The pointer tilts it and moves the lights, so the reflections slide over it. */
(function(){
  var box=document.querySelector('.l3d');if(!box)return;
  var cv=box.querySelector('canvas');
  var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  function fail(){box.classList.add('no-gl')}
  if(!gl)return fail();

  var vs='attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
  var fs=[
  'precision highp float;varying vec2 v;uniform vec2 m;uniform vec2 tilt;uniform float px;',
  // one ring: radii ri..ro, half depth h, edge rounding r
  'float ring(vec3 p,float ri,float ro,float h,float r){',
  ' vec2 q=vec2(length(p.xy)-(ri+ro)*.5,p.z);vec2 d=abs(q)-vec2((ro-ri)*.5,h)+r;',
  ' return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}',
  // proportions measured from the logo file: 1 : .552 : .288
  'vec2 map(vec3 p){',
  ' vec2 a=vec2(ring(p,.553,1.,.17,.085),1.);',
  ' float w=ring(p+vec3(0,0,.03),.284,.556,.12,.045);if(w<a.x)a=vec2(w,2.);',
  ' float y=ring(p-vec3(0,0,.035),-.287,.287,.17,.12);if(y<a.x)a=vec2(y,3.);',
  ' return a;}',
  'vec3 normal(vec3 p){vec2 e=vec2(.002,-.002);return normalize(',
  ' e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}',
  // the room being reflected: diagonal light strips that shift with the pointer
  'float strip(float u,float c,float w){return exp(-pow((u-c)/w,2.));}',
  'vec3 env(vec3 r){',
  ' float u=r.x*.766+r.y*.643+m.x*.55-m.y*.35;',
  ' vec3 c=mix(vec3(.02,.022,.035),vec3(.16,.18,.28),smoothstep(-.4,.9,r.y));',
  ' c+=vec3(1.,.98,.95)*strip(u,.34,.075)*1.15;',
  ' c+=vec3(.99,.75,.04)*strip(u,-.12,.13)*.75;',
  ' c+=vec3(.95,.47,.22)*strip(u,-.55,.08)*.8;',
  ' c+=vec3(.49,.53,1.)*strip(u,.78,.12)*.9;',
  ' return c;}',
  'mat3 rot(vec2 t){float a=cos(t.x),b=sin(t.x),c=cos(t.y),d=sin(t.y);',
  ' return mat3(a,0,-b, 0,1,0, b,0,a)*mat3(1,0,0, 0,c,d, 0,-d,c);}',
  'void main(){',
  ' mat3 R=rot(tilt);',                                 // object -> world
  ' vec3 wo=vec3(0,0,4.2),wd=normalize(vec3(v*1.26,-4.2));',
  ' vec3 ro=wo*R,rd=wd*R;',                             // world -> object
  ' float b=dot(ro,rd),h=b*b-dot(ro,ro)+1.1;if(h<0.){gl_FragColor=vec4(0);return;}',
  ' float t=-b-sqrt(h),end=-b+sqrt(h),best=1e3,bt=t;bool hit=false;',
  ' for(int i=0;i<80;i++){float d=map(ro+rd*t).x;if(d/t<best){best=d/t;bt=t;}',
  '  if(d<.0006){hit=true;bt=t;break;}t+=d;if(t>end)break;}',
  ' float a=hit?1.:1.-smoothstep(0.,px,best);if(a<=0.){gl_FragColor=vec4(0);return;}',
  ' vec3 p=ro+rd*bt;float id=map(p).y;vec3 n=normal(p);',
  // slight dome on the faces, so reflections travel instead of switching on and off
  ' n=normalize(n+vec3(p.xy*.42,0.)*abs(n.z));',
  ' vec3 N=R*n,V=-wd,L=normalize(vec3(m.x*1.5,-m.y*1.5+.45,1.));',
  ' float nv=clamp(dot(N,V),0.,1.),diff=clamp(dot(N,L),0.,1.),fr=pow(1.-nv,3.);',
  ' vec3 base=id<1.5?vec3(.135,.180,.350):id<2.5?vec3(.93,.94,.97):vec3(.988,.753,.039);',
  ' float gloss=id<1.5?1.:id<2.5?.28:.30;',
  ' vec3 col=base*(id<1.5?.55+.65*diff:.62+.40*diff);',
  ' vec3 rf=reflect(-V,N);',
  ' col+=env(rf)*(.20+.8*fr)*gloss;',
  ' col+=vec3(1.)*pow(clamp(dot(rf,L),0.,1.),70.)*.55;',
  ' col+=vec3(.50,.58,1.)*fr*(id<1.5?.55:.12);',        // rim, keeps navy off the near-black
  ' col*=mix(.72,1.,smoothstep(.0,.045,map(p+n*.06).x));', // soft shade in the grooves
  ' col=min(col,1.);',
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
  var um=gl.getUniformLocation(pr,'m'),ut=gl.getUniformLocation(pr,'tilt'),up=gl.getUniformLocation(pr,'px');
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();fail()});

  var still=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]qa\b/.test(location.search);
  var target={x:.25,y:-.15},now={x:.25,y:-.15},last=-1e9,start=null,visible=true,raf=0;
  function size(){var d=Math.min(window.devicePixelRatio||1,2),w=Math.round(box.clientWidth*d);
    if(w&&cv.width!==w){cv.width=cv.height=w;gl.viewport(0,0,w,w)}}
  function draw(intro){
    size();if(!cv.width)return;
    gl.uniform2f(um,now.x,now.y);
    gl.uniform2f(ut,now.x*.55+intro*2.2,now.y*.42);   // yaw, pitch: it turns towards the pointer
    gl.uniform1f(up,.63/cv.width);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function frame(ms){
    raf=0;if(start===null)start=ms;
    var s=ms/1000;
    // nobody pointing (or a phone): drift slowly by itself
    if(ms-last>2600){target.x=Math.sin(s*.55)*.6;target.y=Math.sin(s*.8)*.3-.08}
    now.x+=(target.x-now.x)*.07;now.y+=(target.y-now.y)*.07;
    var k=Math.min((ms-start)/1500,1);
    draw(-Math.pow(1-k,3));
    if(visible&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function run(){if(!still&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
  draw(0);
  addEventListener('resize',function(){draw(0)});
  if(still)return;
  addEventListener('pointermove',function(e){
    var r=box.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    target.x=Math.max(-1,Math.min(1,(e.clientX-cx)/(innerWidth*.45)));
    target.y=Math.max(-1,Math.min(1,(e.clientY-cy)/(innerHeight*.55)));
    last=performance.now();
  },{passive:true});
  document.addEventListener('visibilitychange',run);
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){visible=e[0].isIntersecting;run()}).observe(box);
  run();
})();
