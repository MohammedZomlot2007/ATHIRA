varying vec3 pos,nrm,eye;
uniform bool lite,travelling;
uniform float angle, wave, mirror;
uniform vec3 vertical,tint;
const vec3 shell=vec3(1.37,1.47,.61), core=vec3(1.25,1.26,.49);
float box(vec3 p,vec3 b,float r){
 vec3 q=abs(p)-b+r;
 return length(max(q,0.))+min(max(max(q.x,q.y),q.z),0.)-r;
}
vec3 norm(vec3 p, vec3 b,float r){return normalize(sign(p)*max(abs(p)-b+r,.00001));}
vec3 room(vec3 d, vec3 p){
 float a=atan(d.x,d.z)+angle+p.x*.13;
 float x=sin(a);
 float card=smoothstep(.76,.79,abs(x))*(1.-smoothstep(.94,.97,abs(x)));
 float v=.71+.43*cos(a*4.+d.y*5.+p.y*1.55+p.x*.76)-.32*d.y;
 v*=1.-.93*smoothstep(.4,.43,abs(x))*(1.-smoothstep(.70,.74,abs(x)));
 float rim=exp(-pow(abs(abs(x)-.29)*25.,2.))+.6*exp(-pow(abs(abs(x)-.985)*89.,2.));
 float sky=smoothstep(.42,.81,d.y);
 return tint*(.155+.82*v+card*1.34+2.7*rim)+vec3(1.,.88,.65)*sky*1.08;
}
float fres(vec3 d,vec3 n){return .041+.959*pow(1.-abs(dot(d,n)),5.);}
void main(){
 vec3 p=pos,n=normalize(nrm),d=normalize(p-eye);
 float f=fres(d,n);
 vec3 result=room(reflect(d,n),p)*f,weight=vec3(1.-f);
 d=refract(d,n,1./1.52);
 // Trace internal reflections through a rounded shell. Integrate amber absorption
 // along each segment with a signed-distance approximation of the reservoir.
 for(int bounce=0;bounce<5;bounce++){
  if((travelling||mirror>0.) && bounce==2)break;
  if(lite && bounce==3)break;
  vec3 farT=(shell-sign(d)*p)/max(abs(d),.000001);
  float t=min(min(farT.x,farT.y),farT.z);
  for(int j=0;j<4;j++){
   if(travelling && j==(lite?1:2))break;
   vec3 q=p+t*d;
   t-=max(0.,box(q,shell,.155))/max(.05,dot(norm(q,shell,.155),d));
  }
  vec3 o=p-vec3(0.,.06,0.);
  vec3 inv=1./(d+.000001);
  vec3 lo=-o*inv-core*abs(inv),hi=-o*inv+core*abs(inv);
  float l=max(0.,max(max(lo.x,lo.y),lo.z)),h=min(t,min(min(hi.x,hi.y),hi.z));
  if(h>l){
   for(int k=0;k<3;k++){
    if(travelling && k==(lite?0:1))break;
    l+=max(0.,box(o+l*d,core,.21))/max(.1,-dot(d,norm(o+l*d,core,.21)));
    h-=max(0.,box(o+h*d,core,.21))/max(.1,dot(d,norm(o+h*d,core,.21)));
   }
   if(h>l){
    vec3 inner=norm(o+h*d,core,.21);
    float edge=1.-abs(dot(inner,d));
    float slope=dot(d,vertical);
    float level=(1.086+wave*sin(4.*o.x+6.*o.z)-dot(o,vertical))/(slope+.000001);
    float depth=slope>0.?min(h,level)-l:h-max(l,level);
    weight*=exp(-vec3(.17,.77,1.75)*max(0.,depth));
    weight*=1.-.87*edge;
    result+=weight*room(reflect(d,inner),p)*edge*.45;
    if(level>l && level<h)weight*=.54+.26*sin((level-l)*3.);
   }
  }
  p+=t*d;n=norm(p,shell,.155);
  if(p.z>.609 && abs(p.x)<.91 && abs(p.y-.075)<.76){result+=weight*vec3(.89,.85,.74);weight*=0.;break;}
  vec3 outRay=refract(d,-n,1.52);
  if(dot(outRay,outRay)>.1){
   f=fres(outRay,n);
   result+=weight*(1.-f)*room(outRay,p);
   weight*=f;
   if(weight.r<.009)break;
  }
  d=reflect(d,n); p-=n*.0001;
 }
 vec3 col=result+weight*.18;
 col=col/(1.+max(col-.7,0.)*.7);
 float fade=(1.-smoothstep(-1.46,-.22,pos.y));
 gl_FragColor=mirror>.0 ? vec4(col*vec3(.86,.68,.49),mirror*.59*fade) : vec4(col,1.);
}
