/* QLS ball: one football drawn by one fragment shader. No libraries, no model file, no textures. */
(() => {
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 uRes; uniform vec2 uOff; uniform vec3 uBall; uniform float uRad; uniform mat3 uRot;
uniform float uFloor; uniform float uLit; uniform vec2 uMouse; uniform float uT; uniform vec3 uAcc; uniform float uGlow; uniform float uDim; uniform float uRev; uniform vec3 uHole;
uniform vec4 uGoal; uniform vec2 uYaw; uniform vec3 uNet; /* goal: centre x, half width, z, on. net: where the ball hits, how far it gives */
float gPent,gSeam,gFace;
const float PH=1.618033988749895;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+.1);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);
  return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float fbm(vec2 p){return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+3.);}

/* Truncated icosahedron: 12 pentagons, 20 hexagons. abs() folds the sphere so only ten faces are tested. */
void top2(float v,inout float m,inout float s){if(v>m){s=m;m=v;}else s=max(s,v);}
void pat(vec3 n,out float pent,out float seam){
  vec3 a=abs(n);
  float p=max(dot(a.xy,vec2(.5257311,.8506508)),max(dot(a.yz,vec2(.5257311,.8506508)),dot(a.zx,vec2(.5257311,.8506508))))/.9392336;
  float m=dot(a,vec3(.5773503)),s=-1.; const vec2 H=vec2(.9341724,.3568221); const vec2 M=vec2(.9341724,-.3568221);
  top2(dot(a.xy,H),m,s);top2(dot(a.yz,H),m,s);top2(dot(a.zx,H),m,s);
  top2(dot(a.xy,M),m,s);top2(dot(a.yz,M),m,s);top2(dot(a.zx,M),m,s);
  m/=.9149587;s/=.9149587;
  pent=step(m,p); seam=min(abs(p-m),pent>.5?1.:m-s);
}
vec3 env(vec3 d){
  float y=d.y;
  vec3 c=mix(vec3(.004),vec3(.03),smoothstep(-.2,.9,y));
  /* four floodlight banks */
  vec2 q=vec2(atan(d.x,-d.z),y);
  float s=0.;
  for(int i=0;i<4;i++){float x=-2.25+float(i)*1.5;vec2 k=abs(q-vec2(x,.52))-vec2(.27,.085);
    float b=1.-smoothstep(-.03,.03,max(k.x,k.y));s+=b*1.15;}
  c+=s*vec3(1.);
  c+=uAcc*.55*smoothstep(.26,0.,abs(y-.02))*smoothstep(-.2,.9,d.z)*uGlow;
  return c;
}
vec3 tone(vec3 c){c=c*1.12/(1.+c*.3);c=pow(max(c,0.),vec3(.4545));return mix(c,c*c*(3.-2.*c),.35);}
vec3 shade(vec3 pos,vec3 n,vec3 rd,float r){
  vec3 o=n*uRot; float pent,seam; pat(o,pent,seam);
  float e=.0035,pe,s1,s2,s3; vec3 t=normalize(cross(n,vec3(.31,.9,.2))),b=cross(n,t);
  float w=.02; float h0=smoothstep(0.,w,seam);
  pat((n+t*e)*uRot/length(n+t*e),pe,s1); pat((n+b*e)*uRot/length(n+b*e),pe,s2);
  vec2 g=vec2(h0-smoothstep(0.,w,s1),h0-smoothstep(0.,w,s2))*.55+vec2(sqrt(seam)-sqrt(s1),sqrt(seam)-sqrt(s2))*2.6;
  /* fine leather grain and scuffs from the ground */
  
  float gr=n3(o*78.+40.)-.5,sc=.6*n3(o*5.+9.)+.4*n3(o*vec3(13.,17.,31.)+20.);
  vec3 sn=normalize(n+t*g.x+b*g.y),nn=normalize(sn+(t-b)*gr*.05);
  float dirt=smoothstep(.5,.78,sc);
  vec3 alb=mix(vec3(.86),vec3(.018),pent);
  alb=mix(alb,mix(vec3(.4),vec3(.09),pent),dirt*.42);
  alb*=mix(.12,1.,h0);
  vec3 L1=normalize(vec3(-.55+uMouse.x*.5,.95+uMouse.y*.35,.62)),L2=normalize(vec3(.95,.25,-.55)),L3=normalize(vec3(-.9,.15,-.75));
  float d1=pow(clamp(dot(nn,L1)*.78+.22,0.,1.),1.5),d2=pow(clamp(dot(nn,L2)*.8+.2,0.,1.),2.),d3=max(dot(nn,L3),0.);
  float ao=mix(1.,.25+.75*smoothstep(-1.,.35,n.y),uFloor);
  float fr=pow(1.-max(dot(nn,-rd),0.),4.);
  vec3 H=normalize(L1-rd); float rough=mix(.42,.3,pent);
  float sp=pow(max(dot(nn,H),0.),mix(38.,90.,pent))*mix(.32,.75,pent);
  vec3 c=alb*(vec3(1.)*d1*1.3+vec3(.9)*d2*.38+vec3(.022))*ao*uDim;
  c+=sp*h0*uDim; gPent=pent;gSeam=h0;gFace=max(dot(n,-rd),0.); vec3 rf=reflect(rd,normalize(mix(sn,nn,.12)));
  c+=env(rf)*(.035+.45*fr)*mix(.35,1.,pent)*h0*ao*uDim;
  c+=uAcc*(d3*alb*.75+pow(1.-max(dot(n,-rd),0.),3.)*.85*smoothstep(-.1,.7,dot(n,normalize(vec3(.8,.1,-.5)))))*uGlow;
  return c;
}
float hit(vec3 ro,vec3 rd,vec3 c,float r,out float edge){
  vec3 oc=ro-c; float b=dot(oc,rd),q=dot(oc,oc)-r*r,h=b*b-q; float t=-b;
  edge=length(oc+rd*t)-r; if(h<0.)return -1.; t=-b-sqrt(h); return t>0.?t:-1.;
}
/* ray against a round bar: x = distance along the ray, y = how close it passes */
vec2 bar(vec3 ro,vec3 rd,vec3 a,vec3 b){vec3 u=b-a,w=a-ro;float A=dot(u,u),B=dot(u,rd);
  float s=clamp((B*dot(rd,w)-dot(u,w))/max(A-B*B,1e-4),0.,1.);float t=dot(rd,w)+B*s;return vec2(t,length(w+u*s-rd*t));}
const float GT=1.9; const float GR=.075;
/* the goal is worked out in its own space, so it can face the player */
vec3 G(vec3 v){return vec3(v.x*uYaw.x+v.z*uYaw.y,v.y,-v.x*uYaw.y+v.z*uYaw.x);}
vec2 frame(vec3 ro,vec3 rd){vec3 l=vec3(-uGoal.y,-1.,0.),r=vec3(uGoal.y,-1.,0.),h=vec3(0.,GT+1.,0.);
  vec2 a=bar(ro,rd,l,l+h),b=bar(ro,rd,r,r+h),c=bar(ro,rd,l+h,r+h);if(b.y<a.y)a=b;if(c.y<a.y)a=c;return a;}
float cord(float x,float w){float f=abs(fract(x/.21+.5)-.5)*.21,t=.0085;return smoothstep(t+w,max(t-w,0.),f)*min(1.,t*1.9/w);}
float netZ(vec2 p){vec2 d=p-uNet.xy;return -mix(2.1,.95,clamp((p.y+1.)/(GT+1.),0.,1.))-uNet.z*exp(-dot(d,d)*.9);}
float net(vec3 ro,vec3 rd){
  float t=(-1.5-ro.z)/rd.z,n=0.,k=.72/uRes.y; vec2 p=vec2(0.);
  for(int i=0;i<5;i++){p=ro.xy+rd.xy*t;t=(netZ(p)-ro.z)/rd.z;}
  float x0=-uGoal.y,x1=uGoal.y;
  if(p.x>x0&&p.x<x1&&p.y>-1.&&p.y<GT){vec2 d=p-uNet.xy;float g=exp(-dot(d,d)*.9)*uNet.z;p-=d*g*.22;float w=t*k;
    n=max(cord(p.x-x0,w),cord(p.y+1.,w))*(.5+.45*min(g*1.6,1.));}
  for(int i=0;i<2;i++){float x=i==0?x0:x1;float s=(x-ro.x)/rd.x;vec3 q=ro+rd*s;
    if(s>0.&&q.y>-1.&&q.y<GT&&q.z<0.&&q.z>netZ(vec2(x,q.y))){float w=s*k*2.2;n=max(n,max(cord(q.z,w),cord(q.y+1.,s*k))*.34);}}
  float s=(GT-ro.y)/rd.y;vec3 q=ro+rd*s;
  if(s>0.&&q.x>x0&&q.x<x1&&q.z<0.&&q.z>-.95)n=max(n,max(cord(q.x-x0,s*k),cord(q.z,s*k*3.))*.3);
  return n;}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y-uOff;
  vec3 ro=vec3(0.,.32,5.2),rd=normalize(vec3(uv.x*.36,uv.y*.36-.045,-1.));
  float px=.72/uRes.y*5.2; vec3 col=vec3(0.); float al=0.;
  float fy=-1.;
  if(uFloor<.001){vec3 k=ro-uBall;float kb=dot(k,rd);if(length(k-rd*kb)>uRad+.05){gl_FragColor=vec4(0.);return;}}
  /* wet ground: reflection of the ball and lights, blurred by noise */
  if(uFloor>.001&&rd.y<-.0005){
    float t=(fy-ro.y)/rd.y; vec3 p=ro+rd*t;
    float far=exp(-max(t-3.4,0.)*.16);
    float wet=fbm(p.xz*vec2(.7,.9)+4.); float pud=smoothstep(.36,.62,wet);
    vec2 rip=vec2(noise(p.xz*9.)-.5,noise(p.xz*9.+31.)-.5)*mix(.09,.008,pud);
    vec3 n=normalize(vec3(rip.x,1.,rip.y)); vec3 rr=reflect(rd,n);
    float f=.05+.95*pow(1.-max(dot(n,-rd),0.),5.); f=mix(f*.55,f*1.25+.05,pud);
    vec3 g=vec3(.0035)+vec3(.007)*fbm(p.xz*5.);
    vec2 dd=p.xz-uBall.xz; float hgt=max(uBall.y-uRad-fy,0.);
    float pool=exp(-dot(dd,dd)*.13); g+=vec3(.028)*pool*uLit;
    float line;
    if(uGoal.w>.5){vec3 lp=G(p-vec3(uGoal.x,0.,uGoal.z));vec2 q=vec2(abs(lp.x),lp.z);float lw=max(.05,t*.0016); /* goal line, six-yard box, penalty spot */
      line=smoothstep(lw,lw*.5,abs(q.y))+smoothstep(lw,lw*.5,abs(q.x-uGoal.y-1.9))*step(0.,q.y)*step(q.y,2.7)+smoothstep(lw,lw*.5,abs(q.y-2.7))*step(q.x,uGoal.y+1.9);
      line=min(line,1.)*(1.+.9*smoothstep(9.,3.,length(q)));}
    else line=smoothstep(.055,.035,abs(length(p.xz-vec2(0.,-1.2))-2.9))+smoothstep(.055,.035,abs(p.z+1.2));
    g+=line*vec3(.3)*smoothstep(.12,.75,fbm(p.xz*7.))*(.18+pool*.9);
    float sh=smoothstep(uRad*(1.15+hgt*.5),uRad*.1,length(dd+vec2(-.12,.1)*hgt)); g*=1.-sh*.93/(1.+hgt*1.4)*min(uRev*3.,1.);
    vec3 rc=env(rr)*.9; float ed; float th=hit(p+vec3(0.,.001,0.),rr,uBall,uRad,ed);
    if(th>0.&&uRev>0.){vec3 q=p+rr*th; rc=mix(rc,shade(q,normalize(q-uBall),rr,uRad),min(uRev*1.6,1.));}
    if(uGoal.w>.5){vec2 b=frame(G(p-vec3(uGoal.x,0.,uGoal.z)),G(rr));if(b.x>0.)rc+=vec3(.75)*smoothstep(GR*1.7,GR*.4,b.y)*smoothstep(0.,.3,b.x);}
    col=(g+rc*f)*far*(.3+.7*smoothstep(-1.,-.42,uv.y)); al=smoothstep(26.,9.,t);
  }
  /* floodlight haze */
  float hz=fbm(uv*1.4+vec2(uT*.02,uT*.008));
  col+=.016*smoothstep(-.2,1.2,uv.y)*(.2+hz)*uLit*(1.-.85*uGoal.w);
  vec4 F=vec4((tone(col)+(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022*al)*uFloor,al*uFloor);
  if(uGoal.w>.5)F*=step(uv.y,1.)*step(-1.,uv.y); /* the scene ends where its section ends */
  if(uHole.z>0.)F*=smoothstep(-1.5,1.5,(length(uv-uHole.xy)-uHole.z)*uRes.y*.5);
  float ed; float t=hit(ro,rd,uBall,uRad,ed); float cov=smoothstep(px,-px,ed); vec4 S=vec4(0.);
  if(cov>0.&&uRev>0.){vec3 q=ro+rd*(t>0.?t:-dot(ro-uBall,rd)); vec3 T=tone(shade(q,normalize(q-uBall),rd,uRad));
    T+=(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022;
    /* uRev 0 to .35: black panels and seams arrive. .35 to .55: the film plays in the white panels. to 1: leather */
    float show=smoothstep(0.,.35,uRev),fill=smoothstep(.55,1.,uRev),edge=pow(1.-gFace,1.7);
    S=gPent>.5?vec4(T,1.):vec4(mix(T*.13,T,fill),max(mix(min(.04+1.05*edge,1.),1.,fill),1.-gSeam));
    S*=show*cov;}
  if(uGoal.w>.5){
    float tb=t>0.?t:1e3; vec3 lo=G(ro-vec3(uGoal.x,0.,uGoal.z)),ld=G(rd); float a=net(lo,ld)*uFloor; F=vec4(vec3(.92),1.)*a+F*(1.-a);
    vec2 b=frame(lo,ld); float pw=b.x*.36/uRes.y*1.6,c=smoothstep(GR+pw,GR-pw,b.y)*uFloor*step(0.,b.x),e=clamp(b.y/GR,0.,1.);
    vec4 P=vec4(vec3(.98-.62*e*e),1.)*c;
    if(b.x>tb){F=P+F*(1.-P.a);F=S+F*(1.-S.a);}else{F=S+F*(1.-S.a);F=P+F*(1.-P.a);}
    gl_FragColor=F;
  }else gl_FragColor=S+F*(1.-S.a);
}`;
  window.QLSBall = (canvas, opt = {}) => {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !!opt.strict });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
    const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if (!v || !f) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uRes', 'uOff', 'uBall', 'uRad', 'uRot', 'uFloor', 'uLit', 'uMouse', 'uT', 'uAcc', 'uGlow', 'uDim', 'uRev', 'uHole', 'uGoal', 'uYaw', 'uNet'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
    let scale = opt.scale || 1;
    const size = () => {
      const w = Math.max(2, Math.round(canvas.clientWidth * scale)), h = Math.max(2, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    };
    return {
      setScale(s) { scale = s; }, get scale() { return scale; },
      draw(s) {
        size();
        gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform2f(U.uOff, s.ox || 0, s.oy || 0);
        gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        if (s.floor < 0.001 && s.box) { // only the square around the ball is shaded
          const k = canvas.width / canvas.clientWidth, b = s.box;
          gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor((b.x - b.r) * k), Math.floor((canvas.clientHeight - b.y - b.r) * k), Math.ceil(b.r * 2 * k), Math.ceil(b.r * 2 * k));
        }
        gl.uniform3f(U.uBall, s.x, s.y, s.z); gl.uniform1f(U.uRad, s.r);
        const cx = Math.cos(s.rx), sx = Math.sin(s.rx), cy = Math.cos(s.ry), sy = Math.sin(s.ry), cz = Math.cos(s.rz), sz = Math.sin(s.rz);
        gl.uniformMatrix3fv(U.uRot, false, [cy * cz, cy * sz, -sy, sx * sy * cz - cx * sz, sx * sy * sz + cx * cz, sx * cy, cx * sy * cz + sx * sz, cx * sy * sz - sx * cz, cx * cy]);
        gl.uniform1f(U.uFloor, s.floor); gl.uniform1f(U.uLit, s.lit); gl.uniform2f(U.uMouse, s.mx, s.my);
        gl.uniform1f(U.uT, s.t); gl.uniform3f(U.uAcc, 1.0, 0.64, 0.02); gl.uniform1f(U.uGlow, s.glow); gl.uniform1f(U.uDim, s.dim === undefined ? 1 : s.dim); gl.uniform1f(U.uRev, s.rev === undefined ? 1 : s.rev);
        const o = s.hole || [0, 0, 0]; gl.uniform3f(U.uHole, o[0], o[1], o[2]);
        const q = s.goal || [0, 1, -5, 0], w = s.net || [0, 0, 0]; gl.uniform4f(U.uGoal, q[0], q[1], q[2], q[3]); gl.uniform3f(U.uNet, w[0], w[1], w[2]); gl.uniform2f(U.uYaw, Math.cos(s.yaw || 0), Math.sin(s.yaw || 0));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };
})();
