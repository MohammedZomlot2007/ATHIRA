// Physical dimensions in the local Y-up space of the sculpted Blender mesh.
// A clipped octagonal reservoir gives each facet its own optical path.
uniform sampler2D studio,gallery;
uniform vec3 tincture,extinction; uniform float world; varying vec2 screenUV;
uniform float clockTime, swell, shine,dew;
uniform vec2 lean;
varying vec3 eye, P, N;
const vec3 white=vec3(1.,.85,.62);
vec3 env(vec3 d){
 vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5+shine, asin(clamp(d.y,-1.,1.))*.31831+.5);
 return (exp2(texture2D(studio,uv).rgb*15.)-1.)/16.;
}
float stripe(float x,float a,float width,float feather){
 return 1.-smoothstep(width,width+feather,abs(x-a));
}
vec3 room(vec3 d,vec3 p){
 float a=atan(d.x,d.z)+shine*5.+.025*p.y;
 float x=sin(a);
 float sky=smoothstep(-.82,.7,d.y);
 vec3 c=mix(vec3(.054,.018,.008),vec3(.33,.19,.096),sky);
 c+=vec3(.94,.815,.69)*(.15+stripe(x,-.72,.035,.024)*4.2+stripe(x,.52,.11,.016)*2.6
       +stripe(x,.79,.008,.01)*8.+stripe(d.y,-.66,.055,.03)*4.);
 c+=.53*min(env(d),vec3(7.));
 return c;
}
float fresnel(vec3 d,vec3 n){
 return .042+.958*pow(1.-min(1.,abs(dot(d,n))),5.);
}
void slab(vec3 p,vec3 d,vec3 plane,float end,inout float nearT,inout float farT){
 float c=dot(plane,d),v=(end-dot(p,plane))/(abs(c)<.00001?.00001:c);
 if(c<0.)nearT=max(nearT,v);else farT=min(farT,v);
}
vec3 surface(vec3 q){
 vec3 s=sign(q);
 vec3 gaps=vec3(1.34,.72,1.775)-abs(vec3(q.x,q.z,q.x)+vec3(0.,0.,sign(q.x)*abs(q.z)));
 if(q.y< -2.093)return vec3(0.,-1.,0.);
 if(q.y>.87)return vec3(0.,1.,0.);
 if(gaps.z<min(gaps.x,gaps.y)+.003)return normalize(vec3(s.x,0.,s.z));
 return gaps.x<gaps.y?vec3(s.x,0.,0.):vec3(0.,0.,s.z);
}

// Bubbles are sampled where the refracted ray meets two thin layers inside
// the reservoir. Their positions are in object space, including on reversal.
float beads(vec3 p, vec3 d, float first, float last, float plane, float salt){
 bool side=abs(d.x)>abs(d.z);
 float rayT=(plane-(side?p.x:p.z))/(side?d.x+.000001:d.z+.000001);
 if(rayT<=first || rayT>=last) return 0.;
 vec3 q=p+rayT*d;
 if(q.y>.31 || abs(d.y)>.90) return 0.;
 vec2 uv=vec2(side?q.z:q.x,q.y-.67*clockTime+.042*sin(q.x*8.+clockTime*21.))*vec2(5.7,4.5);
 vec2 cell=floor(uv);
 vec3 seed=fract(sin(dot(cell,vec2(73.54,83.14))+salt)*vec3(1243.72,687.39,795.21));
 if(seed.z<.79)return 0.;
 vec2 rel=(fract(uv)-(.2+.6*seed.xy))/(.026+.09*pow(seed.y,2.));
 float r=length(rel);
 float highlight=exp(-5.*length(rel+vec2(.32,.52)));
 return (.38*smoothstep(.36,.85,r)+1.5*highlight)*(1.-smoothstep(.82,1.28,r));
}
vec3 scenery(vec3 r, vec3 p) {
 vec2 local=vec2(fract(.5+atan(r.x,r.z)*.159155+shine+.14*p.x),clamp(.5-.38*r.y-.067*p.y,.01,.99));
 float row=min(4.,world);
 float i=floor(row);
 vec2 loc=vec2(local.x,1.-(i+local.y)/5.);
 return mix(texture2D(gallery,loc).rgb,texture2D(gallery,loc-vec2(0.,.2)).rgb,fract(row));
}
void main(){
 vec3 p=P,n=normalize(N),ray=normalize(P-eye);
 // Condensation slides down the flat front and reverse panes. Its
 // highlights and transmitted background use the perturbed normal.
 float wet=max(1.-abs(world-1.),1.-abs(world-3.));
 float bead=0.;
 if(wet>.05 && abs(n.z)>.965 && abs(p.x)<1.12){
   vec2 uv=p.xy*vec2(5.45,3.55);
   float col=floor(uv.x);
   float seed=fract(sin(col*62.71)*1936.2);
   uv.y+=dew*(.52+1.9*seed)+seed*19.;
   vec2 cell=floor(uv);
   float id=fract(sin(dot(cell,vec2(73.2,415.3)))*9654.);
   vec2 b=(fract(uv)-vec2(.32+.35*fract(id*41.),.5))/(.048+.175*id*id);
   b.y*=1.16;
   bead=(1.-smoothstep(.81,1.,length(b)))*wet*step(.61,id)*smoothstep(.58,.94,abs(p.x)+.26*abs(p.y+.43));
   n=normalize(n+vec3(b*.78*bead,0.));
 }
 float f=fresnel(ray,n);
 vec3 refl=reflect(ray,n),d=refract(ray,n,1./1.52);
 vec3 color=room(refl,p)*f;
 vec3 q=p+vec3(0.,.60,0.);
 vec3 hit=(vec3(1.34,1.50,.72)-sign(d)*q)/max(abs(d),vec3(.00001));
 float outer=min(hit.x,min(hit.y,hit.z)),enter=0.,leave=12.;
 for(int i=0;i<4;i++){
  vec3 v=vec3((i<2?-1.:1.),0.,(i==0||i==2?-1.:1.));
  slab(p,d,v,1.545,enter,leave);
  float den=dot(d,v);
  if(den>.0001)outer=min(outer,(1.775-dot(p,v))/den);
 }
 vec3 inv=1./(d+.0000001);
 vec3 mn=-q*inv-vec3(1.203,1.244,.588)*abs(inv),mx=-q*inv+vec3(1.203,1.244,.588)*abs(inv);
 enter=max(enter,max(mn.x,max(mn.y,mn.z)));
 leave=min(outer,min(leave,min(mx.x,min(mx.y,mx.z))));
 vec3 exitPoint=p+d*outer;
 vec3 wall=surface(exitPoint);
 vec3 outside=refract(d,-wall,1.52);
 vec3 bounce=room(reflect(d,wall),exitPoint);
 float tir=step(dot(outside,outside),.001);
 vec3 exitLight=tir>.5?bounce*.77:room(outside,exitPoint)+.074*bounce;
 vec3 sampleP=p+d*enter;
 float water=.332+swell*(.82*sampleP.x+.23*sin(sampleP.x*4.+clockTime*24.)+.33*sampleP.z);
 water+=dot(sampleP.xz,lean);
 water+=.027*pow(min(1.,abs(sampleP.x)/1.20),7.)+.010*sin(11.*sampleP.x+clockTime*17.);
 float slope=swell*(.82+.92*cos(sampleP.x*4.+clockTime*24.));
 vec3 fluidNormal=normalize(vec3(-slope-lean.x,1.,-.33*swell-lean.y));
 float direction=dot(d,fluidNormal);float level=enter+(water-sampleP.y)*fluidNormal.y/(direction+.000001);
 float thickness=max(0.,direction>0.?min(leave,level)-enter:leave-max(enter,level));
 float lens=thickness>0.?smoothstep(0.,.066,thickness):0.;
 float meniscus=step(enter,level)*step(level,leave);
 float vertical=smoothstep(-1.79,.66,p.y);
 float perimeter=max(abs(p.x)*.915,abs(p.y+.599)*.85);
 float edge=smoothstep(.825,1.22,perimeter);
 float caustic=pow(max(0.,cos(14.*p.x+2.3*sin(8.*p.z)+clockTime*4.+2.*p.y)),8.)*edge;
 vec3 trans=exp(-extinction*thickness);
 vec3 tint=scenery(refl,p);
 vec3 dispersed=room(refract(ray,n,1./1.505),p);
 exitLight.r+=.071*dispersed.r;
 color+=tint*(.042+.72*f+.20*edge);
 float travel=(p.x+.27*p.y-1.3*sin(clockTime*21.+.76))*4.;float flash=exp(-travel*travel);
 color+=white*(.022+.15*edge)*flash;

 // The photographed backdrop is sampled a second time through the exit
 // facet, displaced by Snell refraction. Partial transmission preserves
 // live lettering, moving light and particles behind the transparent body.
 vec2 bend=vec2(dot(d-ray,normalize(vec3(eye.z,0.,-eye.x)+.00001)),d.y-ray.y);
 vec2 through=clamp(.5+(screenUV-.5)*vec2(.84,.91)+bend*(.32+.14*lens)+
        vec2(.008*sin(6.*p.y+clockTime*29.),.02*swell)*lens, .008,.992);
 float row=min(4.,world);
 vec2 loc=vec2(through.x,(through.y+4.-floor(row))*.2);
 vec3 pane=mix(texture2D(gallery,loc).rgb,texture2D(gallery,loc-vec2(0.,.2)).rgb,fract(row));
 vec3 key=.035+min(vec3(2.5),exitLight)*(.12+.22*edge)+pane*(.34+.26*edge);
 vec3 core=trans*key+(.058+.145*vertical+.37*edge+.63*caustic)*tincture;
 float focus=pow(max(0.,cos(7.*p.y+2.3*sin(6.*p.x+clockTime*19.)+clockTime*24.)),10.);
 core+=tincture*(.19+.26*focus)*(1.-vertical)*(.67+.33*sin(4.*p.x));
 float facet=smoothstep(.16,.66,abs(n.x))*smoothstep(.25,.62,abs(n.z));
 vec3 transmission=mix(key+vec3(.026),core,lens);
 transmission+=meniscus*(mix(tincture,white,.44)*(.29+.24*sin(6.4*level))+.22*scenery(reflect(d,fluidNormal),p));
 if(thickness>.08){
  float fizz=beads(p,d,enter,leave,.258,1.79)+.65*beads(p,d,enter,leave,-.207,2.08);
  transmission+=mix(tincture,vec3(1.),.62)*fizz;
 }
 float heel=exp(-abs(p.y+1.832)*29.);
 transmission+=mix(tincture,vec3(1.),.34)*heel*(.21+.33*caustic+.18*flash);
 float rim=smoothstep(.85,1.32,abs(p.x))*(1.-smoothstep(1.30,1.34,abs(p.x)));
 transmission+=.093*tincture*(facet+rim);
 color+=(1.-f)*transmission;
 float chamfer=step(.37,abs(n.x))*step(.37,abs(n.z));
 float side=abs(n.x)+.27*abs(n.y);
 float band=stripe(abs(p.x),1.088,.009,.025)+stripe(abs(p.x),1.315,.008,.014);
 color*=(1.-.39*side)/(1.+side*color*.37);
 color+=pow(1.-min(1.,abs(dot(n,ray))),3.)*.22*white;
 color+=white*(.64*band*chamfer*(.55+.45*cos(p.y*2.+shine*37.))+.36*stripe(p.y,.704,.003,.008));
 color+=white*.059*smoothstep(.9,1.3,abs(p.x));
 color+=bead*(vec3(.035)+.72*white*pow(max(0.,dot(n,normalize(vec3(-.34,.38,sign(n.z))))),72.));
 color+=.076*white*pow(1.-abs(dot(ray,n)),2.);
 color=1.-exp(-color*1.08);
 float opacity=.204+.381*lens+.36*edge+.40*facet+.24*meniscus+.18*heel+.42*tir+.74*f;
 opacity+=.19*max(color.r,max(color.g,color.b));
 gl_FragColor=vec4(pow(max(color,0.),vec3(.68)),clamp(opacity,.22,.988));
}
