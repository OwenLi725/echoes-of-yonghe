import * as T from "three";
import {createGinkgoLeafGeometry,windDrop} from "./petal";
import {type PainterlyAtmosphereUniforms,MAX_WATER_RIPPLES} from "../celShaders";
import {WISHPOND_COVE as c} from "../../world/worldLayout";
import type {Studio} from "./studio";

function random(i:number){
  const n=Math.sin(87.438*i+3.625)*8152.631;
  return n-Math.floor(n);
}

// Small eddies beneath the willows and in the lee of the bridge piers.
// Keep loose petals clear of the bowl, landings and strings of lamps.
export function eddies(){
  const sites=[
    [-23.737,13.964,1.228,1.314,14],[-20.54,13.041,2.127,.534,23],
    [-17.353,15.77,1.039,2.522,12],[-21.424,18.783,2.514,1.134,9],
    [-29,16.187,2.383,3.713,11],[6.71,15.257,1.733,1.953,12],
    [5.312,19.153,1.241,1.523,11],[-6.747,14.163,1.176,1.471,13],
    [16.4,18.1,4.817,2.47,11],[28.913,14.28,5.21,1.479,17],
    [-35.785,17.264,2.651,3.293,15],[36.019,18.57,2.879,2.357,14]
  ];
  const pieces:{x:number;z:number;size:number;turn:number}[]=[];
  let j=0;
  for(const [a,b,rx,rz,n] of sites){
    for(let i=0;i<n;i++){
      const phi=i*2.4007+j*.146;
      const r=.103+.893*Math.sqrt(random(j+1));
      const x=a+r*rx*Math.sin(phi),z=b+r*rz*Math.cos(phi);
      j++;
      if(Math.hypot(x-c.centerX,z-c.centerZ)<2.06)continue;
      if(pieces.some(p=>(p.x-x)**2+(p.z-z)**2<.036))continue;
      pieces.push({x,z,size:.624+.509*random(j+151),turn:6.283*random(j+37)});
    }
  }
  return pieces;
}

// The same expanding wave that bends the lantern reflection tilts and nudges
// a floating leaf. Evaluate at the petiole so the blade moves as one piece.
export function loosePetals(studio:Studio,air:PainterlyAtmosphereUniforms,waves:T.Vector4[]){
  const first=studio.track(windDrop("spring",false));
  const willow=studio.track(windDrop("summer",false));
  const fan=studio.track(createGinkgoLeafGeometry());
  const material=studio.track(new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{moment:air.uTime,motion:air.uWindStrength,night:air.uClimate,season:air.uSeason,waves:{value:waves}},
    vertexShader:`
      uniform float moment;
      uniform float motion;
      uniform vec3 season;
      uniform vec3 night;
      uniform vec4 waves[${MAX_WATER_RIPPLES}];
      varying vec3 pigment;
      void main(){
        float id=float(gl_InstanceID);
        float seed=fract(id*.72368);
        float t=moment*motion;
        float phase=(.22+.097*seed)*t+id*67.354;
        vec2 p=instanceMatrix[3].xz;
        p+=vec2(.238*sin(phase)+.082*cos(.68*phase),.136*cos(phase*1.387));
        float turn=.65*sin(1.44*phase)+.263*cos(phase*.49);
        float bob=.008+.003*sin(4.791*phase);
        float roll=.089*cos(4.93*phase)+.068*sin(9.736*phase);
        vec2 push=vec2(0.);
        for(int i=0;i<${MAX_WATER_RIPPLES};i++){
          vec4 wave=waves[i];
          if(wave.z<=0.||wave.z>=1.)continue;
          vec2 offset=p-wave.xy;
          float d=length(offset);
          float gap=d-sqrt(wave.z)*(.861+wave.w*1.076);
          if(gap<=-.767||gap>=.17)continue;
          float amp=(1.-wave.z)*wave.w*smoothstep(-.767,-.31,gap)*(1.-smoothstep(.0,.17,gap))*motion;
          float tilted=amp*sin(gap*19.173);
          push+=offset*(amp*.163/(d+.001));
          turn+=tilted*.471;
          roll+=amp*cos(gap*19.173)*.59;
          bob+=.025*tilted;
        }
        vec3 blade=mat3(instanceMatrix)*position;
        blade.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*blade.xz;
        blade.y+=blade.x*roll+.055+max(.003,bob);
        blade.xz+=p+push;
        vec3 tint=mix(vec3(.981,.603,.137),vec3(.959,.284,.064),seed);
        if(season.x>.5)tint=mix(vec3(.991,.656,.54),vec3(.976,.953,.834),seed);
        if(season.y>.5)tint=mix(vec3(.363,.662,.351),vec3(.833,.809,.137),seed);
        pigment=color*tint*(.81+.121*sin(phase)-night.z*.692);
        gl_Position=projectionMatrix*viewMatrix*vec4(blade,1.);
      }
    `,
    fragmentShader:`
      varying vec3 pigment;
      void main(){
        gl_FragColor=vec4(pigment,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  const pieces=eddies();
  const mesh=studio.track(new T.InstancedMesh(first,material,pieces.length));
  const m=new T.Matrix4();
  mesh.name="Floating petals beside the stone steps";
  pieces.forEach(({x,z,size,turn},i)=>{
    m.makeRotationY(turn).scale(new T.Vector3(size,size,size)).setPosition(x,0,z);
    mesh.setMatrixAt(i,m);
  });
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius+=.87;
  studio.root.add(mesh);
  studio.onMove((_t,_air,_x,z)=>{
    const season=air.uSeason.value;
    mesh.visible=season.z<.5&&Math.abs(z-17)<26;
    mesh.geometry=season.x>.5?first:season.y>.5?willow:fan;
  });
}
