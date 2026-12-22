import {WILLOW_DECK} from "../../world/worldLayout";

// Timber follows the actual boards across the water. Give each plank its
// own sawing angle, growth rings, dark knots, nail recesses and worn lip.
// The same engraved edges catch daylight and the reflection of the lamps.
export const pierFinish=`
}else if(key==70.){
  vec2 p=q.xz-vec2(${WILLOW_DECK.x.toFixed(3)},${WILLOW_DECK.z.toFixed(3)});
  float i=floor((1.472-p.y)/.231+.5);
  float seed=patinaHash(vec2(i,82.3));
  float z=p.y-(1.472-.231*i);
  float x=p.x+(seed-.5)*.11;
  vec2 fibre=vec2(x*.384+seed*3.18,z*4.463+i*.475);
  vec3 oak=mineralAt(fibre,vec2(.5,.5));
  float glow=lightness(oak);
  float broad=sin(x*2.87+seed*41.)+.56*cos(x*5.91+i);
  float fw=max(.0001,fwidth(z)+.028*fwidth(x));
  float age=1.-smoothstep(.0008,.012,fw);
  float across=z+.012*broad+.004*oak.r;
  vec2 eye=vec2((x-2.85*(seed-.5))*.54,across+.077*sin(16.74*seed));
  float ring=length(eye);
  float live=1.-smoothstep(.006,.033,fw);
  float twist=exp(-186.*ring*ring);
  across+=eye.y*twist*.79;
  float veins=sin(across*331.+1.72*sin(across*97.+seed*21.)+glow*4.78);
  float wisps=sin(across*1278.+1.5*veins+sin(across*711.+seed*15.));
  float slow=.7*sin(across*77.+.4*veins)+.3*veins;
  float curl=(.96-.3*sin(ring*411.+glow*6.))*exp(-645.*ring*ring)*live;
  float knot=1.-smoothstep(.012,.017,ring+.002*veins);
  float cut=pow(max(0.,veins),6.)*live;
  float split=abs(across+.064*sin(i+5.416)+.0023*veins);
  float nick=(1.-smoothstep(.0006,.0023+fw,split))*age*smoothstep(1.12,1.58,abs(p.x));
  float sawn=(1.+.117*slow+.066*age*wisps-.167*cut-.331*curl-.486*knot-.69*nick);
  float bevel=smoothstep(.002,.016,.1125-abs(z));
  float hole=length(vec2(abs(p.x)-1.435,z));
  float pin=1.-smoothstep(.019,.052,hole);
  float dark=.97-.375*pin-.23*exp(-max(0.,1.684-abs(p.x))*7.);
  float tread=exp(-p.x*p.x*1.83);
  vec2 coil=vec2((p.x+1.445)*.93,p.y-.436)/.884;
  dark*=.42+.58*smoothstep(.166,.243,length(coil));
  float intensity=(.706+.364*seed+.43*glow)*sawn*(.56+.44*bevel)*dark;
  tint=mix(vec3(.217,.084,.037),vec3(.291,.142,.077),seed*.46+.418*tread)*intensity;
  damp=conditions.x*(.52+.46*glow)*smoothstep(.39,.89,up.y);
  tint*=1.-.315*damp;
  float warm=exp(-.986*length(vec2(abs(p.x)-1.68,p.y+2.202)));
  incandescence=vec3(.263,.112,.033)*warm*(.126+.94*conditions.z)*intensity;
  sky=.196+.12*tread+.18*damp;
  polish=.556-.111*glow-.106*bevel-.076*tread-.152*damp;
  h=.00144*age*sawn+.00137*live*glow+.00067*bevel-.00072*pin;
  tint=mix(tint,vec3(.742,.813,.867),snow*bevel*smoothstep(.4,.91,up.y)*(.697-.303*tread));
}else if(key==71.){
  // UVs run along one dressed slab even at the turning joints. The
  // stippled edge and the inner chisel marks follow a different fan
  // on each side of the landing.
  vec3 rock=mineralAt(bend*1.073,vec2(.0,.5));
  vec3 mica=mineralAt(bend*5.021,vec2(.0));
  float v=lightness(rock)+.54*lightness(mica);
  float l=min(st.x,1.-st.x),b=min(st.y,1.-st.y);
  float d=min(l,b);
  float fw=min(.083,fwidth(d)*.46);
  float joint=smoothstep(.0008,.009+fw,d);
  float rim=1.-smoothstep(.008,.04,d+.011*(v-.5));
  float hand=1.-smoothstep(.037,.045,d);
  float s=sin(st.x*218.+st.y*30.+mica.r*4.);
  float comb=(.5+.5*s)*smoothstep(.015,.039,d)*(1.-smoothstep(.059,.081,d));
  float line=abs(d-.078);
  float mark=1.-smoothstep(.001,.004+fw,line);
  float tone=(.614+.755*v)*(.407+.593*joint-.17*rim+.047*hand+.172*comb-.361*mark);
  vec3 cool=vec3(.344,.367,.351)+.217*rock;
  tint=cool*tone;
  damp=conditions.x*(.352+min(.613,v));
  tint*=1.-.483*damp;
  sky=.647;
  polish=.606+.131*rim-.329*damp;
  h=(.00417*v+.0011*comb-.0021*mark+.003*joint)*(1.-smoothstep(.018,.074,fw));
  tint=mix(tint,vec3(.76,.819,.865),snow*(.684+.3*v)*joint);
}else if(key==72.){
  float t=st.x*6.283185*5.+st.y*57.765;
  float strand=sin(t+.384*sin(st.y*13.+t*.4));
  float fuzz=sin(t*3.+1.582*strand);
  float yarn=.762+.126*strand+.067*fuzz+.193*mineralAt(face*6.41,vec2(0.)).r;
  tint=vec3(yarn)*(.921-.244*conditions.x);
  incandescence=vec3(.067,.042,.022)*yarn;
  polish=.821;
  h=.00054*yarn;
`;
