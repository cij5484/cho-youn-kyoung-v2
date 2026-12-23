/*
 * Strings and hairs are ribbons that face the camera. Everything that softens an edge (one pixel, the lens,
 * the vibration) is one half-width, and coverage is its integral: no stored frames, so nothing can smear or repeat.
 */
const common = /* glsl */`
#define PI 3.14159265
uniform vec3 uCam,uKey0,uKey1; uniform vec2 uRad,uLens; uniform vec4 uBow; uniform float uPx,uGap,uLen,uMid,uDark; uniform float uWidth[66]; uniform vec4 uSway[2];
// uShow: how much of the strings, the hair and the wall is there, and how far the hair has thinned into uLines (left, right, upper, lower on the screen).
// uInk: silk a hair wide would vanish on paper, so it is drawn darker there. uCut: the ends of the strings. uTilt: how much each leans on the screen, around a height.
uniform vec4 uShow,uLines; uniform vec2 uCut; uniform vec3 uTilt; uniform float uInk;
const vec3 K0=vec3(1.13,1.06,.96),A0=vec3(.37,.355,.33),K1=vec3(2.05,1.72,1.33),A1=vec3(.046,.040,.033);
// pow() of a negative number is undefined and turns into nothing on some phones.
float sq(float x){return x*x;}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float soft(float depth){float a=uPx*depth,b=uLens.y*(depth-uLens.x);return sqrt(a*a+b*b);}
float cdf(float t){t=clamp(t,-1.,1.);float q=t*t;return .5+t*(.9375-.625*q+.1875*q*q);}
float cover(float s,float r,float w){return cdf((s+r)/w)-cdf((s-r)/w);}
float vib(int id,float y){float n=clamp((y-uMid)/uLen+.5,0.,1.)*32.;int i=int(min(n,31.))+id*33;return mix(uWidth[i],uWidth[i+1],fract(min(n,31.999)))*uRad[id];}
// How far a string stands aside: dragged by the bow at height 0 (x), or plucked (y) at a height (z), as a corner first (w), then as a wave.
float sway(int id,float y){float lo=uMid-.5*uLen,hi=uMid+.5*uLen;if(y<=lo||y>=hi)return 0.;vec4 s=uSway[id];
 return s.x*min((y-lo)/-lo,(hi-y)/hi)+s.y*mix(sin(PI*(y-lo)/uLen),min((y-lo)/(s.z-lo),(hi-y)/(hi-s.z)),s.w);}
float bowZ(float x){return uBow.y*exp(-(sqrt(x*x+1.2)-1.1)/34.);}
// Idle hair hangs in a slight curve; pressed on a string it pulls straight. It gathers towards the tied end.
float bowY(float x){return uBow.x+.03*x+.0045*x*x/(1.+abs(x)*.05)*(1.-min(1.,abs(uBow.y)/uGap));}
float hank(float x){return uBow.z*mix(1.,.5,smoothstep(3.,34.,-x));}
// How much the bow has worked this height of a string: white, matte, twist half hidden. Ragged at both ends.
float worked(float y,float around){float d=abs(y-uBow.x)/uBow.z+.9*(vn(vec3(y*3.,around,5.))-.5);return 1.-smoothstep(1.15,2.6,d);}
float stringShadow(int id,vec3 p,vec3 L,float spread){
 float len=length(L.xz);vec2 dn=L.xz/len,c=vec2(0.,id==0?uGap:-uGap),e=c-p.xz;float t=dot(e,dn);if(t<=0.)return 1.;
 float r=uRad[id];return 1.-cover(e.x*dn.y-e.y*dn.x,r,.05+spread*t+vib(id,p.y+L.y*t/len))*smoothstep(r*.6,r*1.6,t)*uShow.x;}
vec4 lean(int id,vec4 at){at.x+=uTilt[id]*(at.y-uTilt.z*at.w);return at;}
float hairShadow(vec3 p,vec3 L,float spread,float base){
 float t=(bowZ(p.x)-p.z)/L.z;if(t<=0.)return 1.;vec3 h=p+L*t;float w=base+spread*t;
 return 1.-min(cover(h.y-bowY(h.x),hank(h.x)*.9,w+.1),1.)*.72*uShow.y*(1.-uShow.w);}
// Fibre sheen: light on a thread spreads across it, never along it. A sharp lobe over a broad one in the silk's own colour.
vec3 fibre(vec3 n,vec3 T,vec3 V,vec3 L,vec3 key,vec3 al,float shade,float shift,float gloss,float wrap){
 float tl=dot(T,L),nl=dot(n,L),st=sqrt(max(0.,1.-tl*tl));vec3 w=vec3(.31,.29,.255)*wrap;
 vec3 body=max(vec3(0.),(nl+w)/(1.+w));vec3 H=normalize(L+V);
 float a=dot(normalize(T+n*shift),H),b=dot(normalize(T+n*(shift-.12)),H),lit=smoothstep(-.05,.45,nl);
 float back=pow(max(0.,dot(V,-L)),4.)*sq(1.-abs(dot(n,V)));
 return key*shade*(al*st*body*.84+gloss*lit*(vec3(1.,.97,.92)*pow(max(0.,1.-a*a),46.)*.20+al*pow(max(0.,1.-b*b),12.)*.34)+al*al*back*st*.7);}
`

export const stringVertex = common + /* glsl */`
uniform int uId; out vec2 vP; out float vVib; flat out vec3 vF; flat out float vSoft;
void main(){
 float n=clamp(position.x,0.,32.),r=uRad[uId],y=uMid+(n/32.-.5)*uLen+(position.x-n)*600.;
 vVib=uWidth[uId*33+int(n)]*r;
 vec3 c=vec3(sway(uId,y),y,uId==0?uGap:-uGap),V=uCam-c;vF=normalize(vec3(V.x,0.,V.z));
 vSoft=soft(-(viewMatrix*vec4(c,1.)).z);
 vP=vec2(position.y*(r+1.25*(vVib+vSoft)),y);
 gl_Position=lean(uId,projectionMatrix*viewMatrix*vec4(c+vec3(vF.z,0.,-vF.x)*vP.x,1.));}`

export const stringFragment = common + /* glsl */`
uniform int uId; in vec2 vP; in float vVib; flat in vec3 vF; flat in float vSoft; out vec4 o;
float R,K,PLY,yaw,blur;
float ply(float th,float y){return PLY*(th-K*y)/(2.*PI)+.12*(vn(vec3(y*.35/R,2.,uRad.x/R))-.5);}
float tooth(float ph,float y){float u=fract(ply(yaw+ph,y))*2.-1.;u*=u;return R*(1.-mix(.105,.03,worked(y,ph))*u*u);}
vec3 strand(float q,float y){
 float ph=asin(clamp(q/R,-.996,.996)),th=yaw+ph,lay=K*R,run=sqrt(1.+lay*lay);
 vec3 Y=vec3(0.,1.,0.),S=vec3(vF.z,0.,-vF.x),N=vF*cos(ph)+S*sin(ph),A=S*cos(ph)-vF*sin(ph);
 vec3 T0=(Y+A*lay)/run,P=(A-Y*lay)/run,p=vec3(0.,y,uId==0?uGap:-uGap)+N*R,V=normalize(uCam-p);
 float c=ply(th,y),u=fract(c)*2.-1.,id=mod(floor(c),PLY),hw=PI*R/PLY/run,along=(R*th*lay+y)/run;
 float near=1.-smoothstep(.12,.40,blur/hw),fine=1.-smoothstep(.03,.10,blur/hw),used=worked(y,th*2.),v=abs(u);
 float form=mix(.45,1.,1.-smoothstep(.3,1.3,blur/hw)),seam=1.-smoothstep(1.-clamp(blur/hw*2.4,.02,.6),1.,v);
 // Fine threads run along each ply, in three sizes; each size is gone before it gets smaller than what this pixel blurs.
 float slant=.12,f=(u*hw+along*slant)/hw,px=blur/hw;vec3 show=1.-smoothstep(vec3(.75),vec3(1.5),px*vec3(4.5,10.,21.));
 vec3 g=vec3(show.x>0.?vn(vec3(f*4.5,along*.45/R,id*9.+1.)):.5,show.y>0.?vn(vec3(f*10.,along*.5/R,id*7.+4.)):.5,show.z>0.?vn(vec3(f*21.,along*.6/R,id*5.+8.)):.5)-.5;
 float thread=dot(g*show,vec3(.7,.8,.7));
 // Silk lets light through: the groove is shallow for the light inside it, uneven along its way, and only the shine sees the full relief.
 float groove=smoothstep(.5,1.,v)*mix(1.,.5,used)*form*mix(.35,1.,vn(vec3(along*1.7/R,id*3.,9.))),relief=u/sqrt(1.16-u*u)*seam*form;
 vec3 n=normalize(N+P*(relief*mix(.46,.30,used)+thread*.30)),T=T0-P*slant,shine=normalize(N+P*(relief*.55+thread*.55));T=normalize(T-n*dot(T,n));
 vec3 al=vec3(.585,.60,.565)*(1.+thread*.42);
 al*=mix(vec3(1.),vec3(.90,.88,.83),groove);
 // rosin: a haze that breaks into specks, thinner in the grooves
 float speck=near*used>0.?vn(vec3(th*R*44.,y*44.,id)):.5,haze=used*(.58+.55*max(0.,mix(.5,speck,near)-.3));
 al=mix(al,vec3(.655,.66,.61),clamp(haze,0.,.92)*(1.-.45*groove));
 if(uId==1&&id<.5){float dyed=cover((u-.12)*hw,hw*.13,max(blur,hw*.06));al=mix(al,vec3(.125,.034,.78)*(.9+.8*thread),dyed*.7*(1.-.6*haze));}
 float shift=thread*.28,gloss=1.-.85*used,ao=1.-.16*groove;
 float s0=hairShadow(p,uKey0,.12,.10),s1=hairShadow(p,uKey1,.10,.10);
 vec3 sky=mix(vec3(2.02,1.93,1.70),vec3(1.86,1.83,1.76),.5+.5*dot(n,normalize(uKey0+vec3(0.,.5,0.))));
 // crisp glints where single threads cross the crown of a ply
 vec2 glint=vec2(dot(shine,normalize(uKey0+V)),dot(shine,normalize(uKey1+V)));
 glint=pow(max(vec2(0.),glint),vec2(70.))*smoothstep(-.05,.22,thread)*(1.-smoothstep(.45,.85,v))*show.x*gloss;
 // the side light belongs to the string that sounds
 float spot=1.-.58*clamp((uId==0?-1.:1.)*uBow.y/uGap,0.,1.);
 return mix(fibre(n,T,V,uKey0,K0*.45,al,s0*mix(ao,1.,.3),shift,gloss*1.7,2.6)+al*A0*sky*ao+K0*s0*glint.x*.30,
            fibre(n,T,V,uKey1,K1*spot*1.1,al,s1*mix(ao,1.,.2),shift,gloss*1.25,1.2)+al*A1*(1.35+2.6*max(0.,dot(n,uKey0)))*ao+K1*spot*s1*glint.y*.30,uDark);}
void main(){
 R=uRad[uId];PLY=4.;K=1.24/R;yaw=atan(vF.x,vF.z);
 float s=vP.x,y=vP.y,w=1.25*sqrt(vSoft*vSoft+vVib*vVib),l=tooth(-.5*PI,y),r=tooth(.5*PI,y);
 float a=(cdf((s+l)/w)-cdf((s-r)/w))*uShow.x,end=.03*(uCut.y-uCut.x);a*=smoothstep(uCut.x-end,uCut.x+end,y)*(1.-smoothstep(uCut.y-end,uCut.y+end,y));if(a<.002)discard;
 // Average only the part of the string that passes this pixel. Coverage is exact, so few taps are enough.
 // A sounding string also rolls, so its lit and dark sides mix.
 float roll=smoothstep(.1,1.,vVib/R)*.75;vec2 span=mix(vec2(max(-l,s-w),min(r,s+w)),vec2(-l,r),roll);bool one=w<R*.06;float count=one?1.:9.,total=0.;blur=one?w:max(min(w,R)*.16,vSoft*.8);vec3 sum=vec3(0.);
 for(float i=0.;i<count;i++){
  float q=mix(span.x,span.y,(i+.5)/count),t=(s-q)/w,k=mix(max(.001,pow(max(0.,1.-t*t),2.)),.5,roll);
  sum+=k*strand(q,y+(fract(i*.618+.5)-.5)*2.*(one?0.:vSoft*.8+vVib*.35));total+=k;}
 o=vec4(sum/total*mix(1.,.34,uInk)*a,a);}`

// Hundreds of hairs overlap at every pixel, so they are lit per vertex: once for the upper side, once for the lower.
export const hairVertex = common + /* glsl */`
in vec4 hair; uniform float uReach; out vec3 vHigh,vLow; out float vS,vW,vX; flat out vec3 vHair;
vec3 path(float x){
 float h=x-uBow.w,s=hair.z,stray=step(.99,s),press=exp(-x*x*.3)*smoothstep(1.2,2.6,abs(uBow.y));
 float across=hair.x*.88+.17*sin(h*.15+s*40.)+.03*sin(h*.37+s*90.)+stray*sign(hair.x)*mix(.62,.25,min(1.,abs(uBow.y)/uGap))*exp(-sq((x-mix(-3.,6.,fract(s*431.)))/6.));
 return vec3(x,bowY(x)+across*hank(x),bowZ(x)+hair.y*mix(1.,.5,press)+.03*sin(h*.23+s*60.)*(1.-press));}
void main(){
 float t=position.x,x=t<0.?t*(8.+230.*t*t*t*t):t*uReach,s=hair.z;vec3 p=path(x),T=normalize(path(x+.03)-p),V=normalize(uCam-p),side=normalize(cross(T,V));
 vW=soft(-(viewMatrix*vec4(p,1.)).z);vS=position.y*(hair.w+vW);vX=x-uBow.w;vHair=vec3(hair.w,s,uShow.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(p+side*vS,1.);
 float tone=h11(s*97.),run=vn(vec3(vX*.8,s*80.,1.)),deep=clamp((hair.y+.13)/.26,0.,1.),shift=(tone-.5)*.06+(run-.5)*.05;
 vec3 al=mix(vec3(.56,.545,.485),vec3(.715,.70,.65),tone*.8+.2*run);
 al*=1.+.20*exp(-sq((p.x-3.+5.*(tone-.5))/5.))*(1.-uDark); // one soft gloss along the hank, feathered hair by hair
 float s0=mix(.84,1.,stringShadow(0,p,uKey0,.16)*stringShadow(1,p,uKey0,.16))*mix(.68,1.,deep);
 float s1=mix(.7,1.,stringShadow(0,p,uKey1,.04)*stringShadow(1,p,uKey1,.04))*mix(1.,.55,deep);
 // The side light runs almost along the hair and would leave it black, so it is turned across it, and it pools where the bow meets the string.
 vec3 side1=normalize(V-side*.95+uKey1*.35);float pool=mix(.22,1.25,exp(-p.x*p.x*.012))*mix(.40,2.1,pow(h11(s*31.),2.2))*(1.+1.5*smoothstep(.35,.95,hair.x)*exp(-p.x*p.x*.03));
 for(int i=0;i<2;i++){
  vec3 n=normalize(side*(i==0?.65:-.65)+cross(side,T)*.76);
  vec3 c=mix(fibre(n,T,V,uKey0,K0,al,s0,shift,.8,1.)+al*A0*mix(.72,1.,deep),
             pool*fibre(n,T,V,side1,K1,al*mix(vec3(.80),al,.5),s1,shift*2.2,.9,.8)+al*A1*mix(1.,.55,deep),uDark);
  if(i==0)vHigh=c;else vLow=c;}
 // The bow leaves hair by hair, until one hair is left for each of the two lines of the next scene.
 if(uShow.w>0.){
  float k=smoothstep(.1,.85,uShow.w),px=uPx*-(viewMatrix*vec4(p,1.)).z,last=exp(-6.5*smoothstep(0.,.8,uShow.w));vec4 m=projectionMatrix*viewMatrix*vec4(p,1.);vec2 at=m.xy/m.w;
  vec2 off=gl_Position.xy/gl_Position.w-at;
  gl_Position=vec4(mix(at,vec2(mix(uLines.x,uLines.y,t*.5+.5),hair.x>0.?uLines.z:uLines.w),k)+mix(off,vec2(0.,(off.y<0.?-1.5:1.5)*uPx*projectionMatrix[1][1]),k),0.,1.);
  vS=mix(vS/px,position.y*1.5,k);vW=mix(vW/px,1.,k);vHair.x=mix(vHair.x/px,.5,k);
  if(s<.991||s>.996)vHair.z*=clamp((last*1.35-s)/(last*.35),0.,1.);
  vHigh=mix(vHigh,vec3(.035),k);vLow=mix(vLow,vec3(.035),k);}}`

export const hairFragment = common + /* glsl */`
in vec3 vHigh,vLow; in float vS,vW,vX; flat in vec3 vHair; out vec4 o;
void main(){
 float r=vHair.x,a=cover(vS,r,vW)*vHair.z;if(a<.002)discard;
 float v=clamp(vS/(r+vW),-1.,1.),clear=1.-smoothstep(.5,2.2,vW/r);vec3 c=mix(vLow,vHigh,.5+.5*v)*(1.-.3*v*v);
 if(clear>0.)c=mix(c,c*1.12+.03*(1.-uDark),clear*vn(vec3(vX*22.,vHair.y*50.,v*2.))); // rosin dust
 o=vec4(c*a,a);}`

export const fuzzVertex = common + /* glsl */`
in vec4 fuzz; uniform int uId; out vec3 vP; out float vS,vFade; flat out vec2 vW;
vec3 path(float u){
 float R=uRad[uId],y=uBow.x+fuzz.x*uBow.z*2.1,k=fract(fuzz.w*37.),turn=fuzz.w*6.283,l=fuzz.z*R*u,lift=mix(.10,.85,k*k)*(1.4-.4*u);
 return vec3(0.,y+l*sin(turn+u*(k-.5)*2.),uId==0?uGap:-uGap)+(R*.97+l*lift)*vec3(sin(fuzz.y+l*cos(turn)/R),0.,cos(fuzz.y+l*cos(turn)/R));}
void main(){
 vec3 p=path(position.x),t=normalize(path(position.x+.05)-p);p.x+=sway(uId,p.y);float d=-(viewMatrix*vec4(p,1.)).z,w=soft(d),v=vib(uId,p.y);
 vW=vec2(.0028+.0024*fract(fuzz.w*91.),sqrt(w*w+v*v));vec3 f=normalize(vec3(uCam.x,0.,uCam.z-(uId==0?uGap:-uGap)));
 vFade=(1.-position.x*position.x)*(1.-smoothstep(.05,.3,(v+abs(uLens.y*(d-uLens.x))*2.)/uRad[uId]))*mix(.45,1.,1.-smoothstep(.3,.8,abs(dot(f,vec3(sin(fuzz.y),0.,cos(fuzz.y))))));vS=position.y*(vW.x+vW.y);p+=normalize(cross(t,uCam-p))*vS;vP=p;vFade*=uShow.x*uShow.y;
 gl_Position=lean(uId,projectionMatrix*viewMatrix*vec4(p,1.));}`

export const fuzzFragment = common + /* glsl */`
in vec3 vP; in float vS,vFade; flat in vec2 vW; out vec4 o;
void main(){
 float a=cover(vS,vW.x,vW.y)*vFade*.8;vec3 al=vec3(.62,.61,.56),V=normalize(uCam-vP);
 vec3 c0=al*(A0+K0*.62*hairShadow(vP,uKey0,.12,.10)),c1=al*(A1*2.+K1*(.16+.5*pow(max(0.,dot(V,-uKey1)),2.))*hairShadow(vP,uKey1,.1,.1));
 o=vec4(mix(c0,c1,uDark)*a,a);}`

// Rosin shaken off where the bow turns: falls slowly, drifts, and only shows in the dark, where the side light catches it.
export const dustVertex = common + /* glsl */`
in vec4 mote; uniform float uNow; out vec2 vQ; flat out vec3 vD;
void main(){
 float s=fract(mote.z),age=uNow-mote.w,life=.9+1.3*h11(s*57.);
 if(age<0.||age>life){gl_Position=vec4(0.,0.,2.,1.);return;}
 vec3 p=vec3(mote.x,mote.y,mote.z<1.?uGap:-uGap);float push=1.-exp(-age*3.);
 p+=vec3((h11(s*13.)-.5)*1.5*push+.07*sin(age*3.+s*40.),-.16*age-.42*age*age,(h11(s*29.)-.35)*.9*push);
 float depth=-(viewMatrix*vec4(p,1.)).z,r=.006+.013*pow(h11(s*71.),3.),w=soft(depth),R=r+w;vec3 V=normalize(uCam-p),side=normalize(cross(vec3(0.,1.,0.),V));
 vQ=position.xy*R;vD=vec3(r,w,uDark*smoothstep(0.,.06,age)*(1.-smoothstep(.45*life,life,age))*min(1.,r*r/(R*R)*3.)*(.35+.65*h11(s*17.)));
 gl_Position=projectionMatrix*viewMatrix*vec4(p+side*vQ.x+cross(V,side)*vQ.y,1.);}`

export const dustFragment = /* glsl */`
in vec2 vQ; flat in vec3 vD; out vec4 o;
void main(){float a=vD.z*(1.-smoothstep(max(0.,vD.x-vD.y),vD.x+vD.y,length(vQ)));if(a<.004)discard;o=vec4(vec3(1.25,1.10,.86)*a,a);}`

export const wallVertex = common + /* glsl */`
uniform vec3 uFace; out vec3 vP; out vec2 vN;
void main(){vec3 side=vec3(uFace.z,0.,-uFace.x);vP=-uFace*(uGap+4.)+side*position.x*120.+vec3(0.,position.y*120.,0.);
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);vN=gl_Position.xy/gl_Position.w;}`

export const wallFragment = common + /* glsl */`
in vec3 vP; in vec2 vN; out vec4 o;
void main(){
 float s0=stringShadow(0,vP,uKey0,.10)*stringShadow(1,vP,uKey0,.10)*mix(1.,hairShadow(vP,uKey0,.09,.7),.8);
 // .952 .896 .815 leaves the tone curve as the site's own paper, #f4f0e8
 vec3 paper=vec3(.952,.896,.815)*mix(vec3(.70,.665,.62),vec3(1.),s0);
 float beam=smoothstep(-.9,.1,vN.x+vN.y*.35)*(1.-smoothstep(.35,1.5,vN.x+vN.y*.35))*mix(.25,1.,smoothstep(-1.2,1.,vN.y));
 vec3 dark=vec3(.0100,.0085,.0066)+vec3(.030,.0205,.0125)*beam;
 float k=smoothstep(0.,1.,uDark*1.6-.6*clamp(.5+.5*vN.x,0.,1.));
 o=vec4(mix(paper,dark,k)*uShow.z,uShow.z);}`

export const screenVertex = /* glsl */`out vec2 vU; void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`

export const screenFragment = /* glsl */`
in vec2 vU; out vec4 o; uniform sampler2D uImage; uniform float uDark;
void main(){
 vec4 t=texture(uImage,vU);vec3 c=t.rgb/max(t.a,.001);c*=1.-.35*uDark*smoothstep(.35,.85,length(vU-.5));
 c=mix(c,.7+.3*tanh((c-.7)/.3),step(.7,c));
 vec3 e=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
 vec3 p=fract(gl_FragCoord.xyx*.1031);p+=dot(p,p.yzx+33.33);
 o=vec4((e+(fract((p.x+p.y)*p.z)-.5)*mix(2.,5.,uDark)/255.)*t.a,t.a);}`
