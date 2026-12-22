import * as THREE from 'three';
import { HALL_COLUMNS, WORLD_BUTTER_LAMPS, WORLD_SEATED_MONKS, WORLD_WOODFISH } from '../world/worldLayout';

/**
 * Burnished Jinzhuan bricks and the runner share a continuous light field.
 * Window light, the edge of the altar, and the cushions belong to this
 * room. They survive both the cutaway and the no-shadow mobile tier.
 */
export function sanctumFloor(stone:THREE.Texture,rug:THREE.Texture) {
  const contacts = WORLD_SEATED_MONKS.filter(m=>m.x>0).map(m=>
    'seat=min(seat,distance(q,vec2('+m.x.toFixed(3)+','+m.z.toFixed(3)+')));'
  ).join('\n');
  const coord=(x:number,z:number)=>"vec2("+x.toFixed(3)+","+z.toFixed(3)+")";
  const pillars=HALL_COLUMNS.filter(([x])=>x>0).map(([x,z])=>
    "pillar=min(pillar,distance(q,"+coord(x,z)+"));"
  ).join("\n");
  const reflections=HALL_COLUMNS.map(([x,z])=>
    "upright=max(upright,vermilion("+coord(x,z)+"-p,ray,roughness));"
  ).join("\n");
  const oils=WORLD_BUTTER_LAMPS.map(({x,z,index:i})=>
    "glint+=oil["+i+"]*sheen("+coord(x,z)+"-p,ray,1.29,.073,roughness*.67);"
  ).join("\n");
  return new THREE.ShaderMaterial({
    uniforms:{
      tiles:{value:stone},weave:{value:rug},
      dim:{value:0},lamps:{value:0},oil:{value:new Float32Array(WORLD_BUTTER_LAMPS.length)},
      stand:{value:new THREE.Vector2(WORLD_WOODFISH.x+.12,WORLD_WOODFISH.z)}
    },
    vertexShader:`
      varying vec3 pos;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D tiles, weave;
      uniform float dim,lamps,oil[${WORLD_BUTTER_LAMPS.length}];
      uniform vec2 stand;
      varying vec3 pos;
      float pool(vec2 offset,vec2 size) {
        vec2 p=offset/size;
        return exp(-dot(p,p));
      }
      float penumbra(float d,float radius) {
        return mix(.13,1.,.52*smoothstep(radius*.91,radius*1.17,d)+.48*smoothstep(radius,radius*2.38,d));
      }
      // Integrate a line over a pixel footprint, even when the joint is
      // narrower than a pixel. Derivatives belong to the continuous grid.
      vec2 grooves(vec2 r,vec2 span,float width) {
        vec2 halfStep=.5*span;
        return clamp((min(r+halfStep,vec2(width))-max(r-halfStep,vec2(-width)))/span,0.,1.);
      }
      float kiln(vec2 id) {
        vec3 p=fract(id.xyx*vec3(.11369,.13787,.10987));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      // Distance between the reflection ray and a small source above it.
      // Widen the lobe along the sightline on this waxed, worn surface.
      float sheen(vec2 d,vec3 ray,float height,float size,float fuzz) {
        float along=dot(d,ray.xy);
        float sigma=size+max(0.,along)*fuzz;
        float across=d.x*ray.y-d.y*ray.x;
        vec2 r=vec2(across,along*ray.z-height)/vec2(sigma,sigma*1.35);
        return exp2(-1.4427*dot(r,r))*smoothstep(-.1,.35,along)*size/sigma;
      }
      // Vertical column and the two separated lanterns in each bay.
      float vermilion(vec2 d,vec3 ray,float fuzz) {
        float along=dot(d,ray.xy);
        float across=abs(d.x*ray.y-d.y*ray.x);
        float spread=.032+max(.0,along)*fuzz;
        float y=along*ray.z;
        return (1.-smoothstep(.285-spread,.34+spread,across))
          *smoothstep(.14,.37+spread,y)*(1.-smoothstep(4.5,5.48+spread,y))/(1.+spread*1.4);
      }
      float lanternPair(vec2 p,vec3 ray,float rough){
        float center=mix(-1.,1.,step(0.,p.x));
        return sheen(vec2(center*5.56,-38.22)-p,ray,5.06,.27,rough)
              +sheen(vec2(center*8.18,-38.22)-p,ray,4.98,.31,rough);
      }
      // Reflect the openings at the point where a ray strikes a real wall.
      vec3 lattice(vec2 p,vec3 ray,float rough,vec3 sky,vec3 gold) {
        float east=(mix(-11.58,11.58,step(0.,ray.x))-p.x)/(abs(ray.x)<.001?mix(-.001,.001,step(0.,ray.x)):ray.x);
        float end=(mix(-46.06,-29.1,step(0.,ray.y))-p.y)/(abs(ray.y)<.001?mix(-.001,.001,step(0.,ray.y)):ray.y);
        float side=step(east,end);
        float d=max(.001,min(east,end));
        float blur=min(1.,.04+rough*d);
        float h=ray.z*d;
        vec2 hit=p+ray.xy*d;
        float u=mix(abs(hit.x)-6.68,hit.y+45.27,side);
        float pane=mix(1.47,1.48,side);
        float bars=abs(fract(u/pane+.5)-.5);
        float gap=.065+.87*smoothstep(.02,.105+blur*.41,.5-bars);
        float sill=smoothstep(.68-blur,.94+blur,h)*(1.-smoothstep(4.38-blur,4.9+blur,h));
        float gate=step(.0,ray.y)*(1.-side)*(1.-smoothstep(4.22-blur,4.94+blur,abs(hit.x)));
        float shade=mix(.021,.162,side)*(.97+.78*dim);
        return mix(gold*gap*sill*shade,sky*(.148-.092*dim)*(1.-smoothstep(4.89,6.51,h)),gate)
          *smoothstep(.0,.32,d)*max(.48,1.-d*.036);
      }
      void main() {
        vec2 p=pos.xz;
        vec2 q=vec2(abs(p.x),p.y);
        vec3 v=normalize(cameraPosition-pos);
        vec2 carpetUV=(p-vec2(0.,-35.8))*vec2(1./4.40,-1./13.6)+.5;
        vec3 carpet=texture2D(weave,carpetUV).rgb;
        float fringe=max(abs(carpetUV.x-.5),abs(carpetUV.y-.5));
        float rug=1.-smoothstep(.499,.501,fringe);
        float seat=8.;
        ${contacts}
        float pillar=16.;
        ${pillars}
        float underTable=length(max(vec2(0.),vec2(q.x-5.81,q.y+40.57)));
        float edge=min(11.87-q.x,q.y+46.23);
        float occlusion=penumbra(pillar,.56)*penumbra(seat,.641)*
          penumbra(distance(p,stand),.87)*mix(.065,1.,smoothstep(0.,.93,underTable))*
          mix(.24,1.,smoothstep(0.,1.6,edge))*mix(.53,1.,smoothstep(.5,.512,fringe)+rug);
        // Fine-matched, 615 mm square fired bricks. Catch light on one
        // worn arris while the joint itself remains dark and very thin.
        vec2 st=(p+vec2(.3075,37.95))/.615;
        vec2 span=max(fwidth(st),vec2(.0001));
        vec2 edgeOfTile=fract(st+.5)-.5;
        vec2 seams=grooves(edgeOfTile,span,.0023);
        float joint=max(seams.x,seams.y);
        vec2 rounded=grooves(edgeOfTile,span,.0083);
        float rim=max(rounded.x,rounded.y);
        float tilt=kiln(floor(st))-.5;
        float engrave=kiln(floor(st).yx-vec2(4.,14.))-.5;
        vec3 clay=texture2D(tiles,p*.522).rgb-.5;
        vec3 soot=texture2D(tiles,vec2(p.y*1.83-p.x*.625,p.x*1.943+p.y*.47)).rgb-.5;
        vec3 patina=texture2D(tiles,p*4.802+clay.rr*.022).rgb-.5;
        float grain=.31*clay.r+.175*soot.r+.182*clay.b+.125*soot.b+.141*patina.b;
        float speck=max(.0,patina.b-.354);
        float walked=pool(vec2(q.x-3.51,q.y+35.02),vec2(1.33,4.85));
        vec3 stone=vec3(.055,.058,.063)*(1.+tilt*.23+grain)
          +vec3(.004,.001,-.003)*(engrave+.6*clay.g)+speck*.05;
        // Narrow soft stripes of light fall from the actual east and west
        // bays. A separate reflection moves across them with the viewer.
        float side=pool(q-vec2(9.26,-35.7),vec2(3.2,7.4));
        float gate=pool(q-vec2(0.,-28.6),vec2(5.7,6.8));
        float inset=smoothstep(.03,.24,abs(fract((p.y-q.x*.28)/1.48)-.5));
        float lanterns=pool(q-vec2(5.67,-38.5),vec2(1.98,1.9));
        float approach=pool(q-vec2(0.,-39.84),vec2(6.15,2.92));
        float ambient=.47+.31*side+.21*inset*side+.91*gate;
        vec3 sky=mix(vec3(.87,.91,1.05),vec3(.34,.39,.60),dim);
        vec3 gold=vec3(1.,.575,.245);
        vec3 indirect=sky*ambient+gold*(lanterns*(1.22+dim*.31)+approach*(1.27+.61*lamps));
        float along=max(.001,length(v.xz));
        vec3 ray=vec3(-v.xz,max(.0001,v.y))/along;
        float luster=clamp(.65+.16*walked+.39*clay.g+.31*soot.g+.24*patina.b+.31*engrave,.23,1.05);
        float roughness=.107-.064*luster;
        float wash=lanternPair(p,ray,roughness)+.66*(
          sheen(vec2(3.65,-30.52)-p,ray,4.79,.325,roughness)
          +sheen(vec2(-3.65,-30.52)-p,ray,4.79,.325,roughness)
          +sheen(vec2(7.36,-30.52)-p,ray,4.79,.325,roughness)
          +sheen(vec2(-7.36,-30.52)-p,ray,4.79,.325,roughness));
        float glint=0.;
        ${oils}
        float upright=0.;
        ${reflections}
        float graze=.65+.95*pow(1.-clamp(v.y,.0,1.),2.);
        vec3 reflected=lattice(p,ray,roughness,sky,gold);
        reflected+=gold*(wash*.35+glint*.79+approach*.028);
        reflected=mix(reflected,vec3(.046,.012,.007)*mix(1.,.51,dim),min(1.,upright));
        reflected*=graze*luster*(1.-rim*.66)*smoothstep(.0,.32,along);
        float silk=smoothstep(.417,.487,fringe);
        vec3 slate=stone*indirect*(1.-.682*joint-.134*rim)
          +gold*.0077*rim*max(.0,sign(edgeOfTile.x*rounded.x-edgeOfTile.y*rounded.y))+reflected;
        vec3 runner=carpet*(indirect*.745+vec3(.16,.098,.052))*(.93+.11*silk);
        gl_FragColor=vec4(mix(slate,runner,rug)*occlusion,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}
