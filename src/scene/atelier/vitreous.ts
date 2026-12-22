import * as T from "three";
import {mountedSilks,workshopPaint} from "./wardrobe";

// Wrap the gold with a very broad reflection on the left and an interrupted
// strip on the right. Turn the model through the light to read the chasing.
export function mountMaterial(){
  const {cloth,tablets}=workshopPaint();
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{tCloth:{value:cloth},tTablets:{value:tablets}},
    vertexColors:true,
    vertexShader:`
      attribute vec3 surface;
      varying vec3 local,xyz,nrm,stock;
      void main(){
        local=surface;
        stock=color;
        xyz=(modelMatrix*vec4(position,1.)).xyz;
        nrm=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.);
      }
    `,
    fragmentShader:`
      varying vec3 local,xyz,nrm,stock;
      ${mountedSilks}
      float spot(vec3 n,vec3 light,float hard){
        return pow(max(0.,dot(n,normalize(light))),hard);
      }
      float paper(vec3 r,float width,float centre){
        float h=abs(r.y-centre);
        return 1.-smoothstep(width*.37,width,h);
      }
      void main(){
        vec3 eye=normalize(cameraPosition-xyz),n=normalize(nrm);
        if(dot(n,eye)<0.)n=-n;
        vec3 r=reflect(-eye,n);
        float edge=pow(max(0.,1.-dot(n,eye)),3.);
        float k=floor(local.z+.5);
        vec3 mainLight=normalize(vec3(-.64,.795,.72));
        float key=.25+.62*max(dot(n,mainLight),0.)+.294*max(0.,dot(n,normalize(vec3(.3,.432,1.))));
        float diffuse=key*(.879+.115*clamp(xyz.y,-1.,1.)+.089*n.y);
        float window=spot(r,vec3(-.53,.78,.43),39.)+.75*spot(r,vec3(-.713,.393,.15),12.);
        float lamp=spot(r,vec3(.63,.13,.47),118.)+.58*spot(r,vec3(.6,.09,.4),14.);
        vec3 amber=vec3(1.,.52,.171),cool=vec3(.785,.943,1.);
        vec3 reflection=cool*window+vec3(1.,.81,.57)*lamp+amber*spot(r,vec3(.65,.82,-.424),27.);
        vec3 hue=stock,lit=vec3(0.);
        if(k>=30.){
          vec2 uv=local.xy;
          vec3 embroidery=mounted(uv,k);
          float metal=smoothstep(.27,.81,embroidery.r)*(1.-smoothstep(.17,.55,embroidery.b));
          float twist=sin(uv.x*1370.+sin(uv.y*90.)*.73);
          vec3 gleam=vec3(1.,.91,.721)*metal*(.34*lamp+.51*window+.199*edge);
          float satin=k<36.?.836:1.;
          lit=hue*embroidery*(diffuse*satin+.258)+gleam;
          lit+=hue*vec3(.947,.689,.427)*(.05+.1*metal)*edge;
          if(k<36.)lit*=1.+.04*twist*(1.-smoothstep(.0002,.002,fwidth(uv.x)));
          else lit+=reflection*vec3(.17,.145,.1)*(.22+.78*metal);
        }else if(k==1.||k==5.){
          float flash=paper(r,.18,.27)+.22*paper(r,.071,-.13)+.43*paper(r,.13,-.213);
          float ambient=.294+.294*r.y+.412*key+.822*flash+.406*edge;
          lit=hue*ambient+sqrt(hue)*reflection*1.6;
          lit+=vec3(1.,.715,.312)*edge*.182;
        }else if(k==3.){
          lit=hue*(diffuse+.29)+reflection*.983+vec3(.084,.11,.116)*edge;
          lit+=sqrt(hue)*(.13+.35*edge);
        }else{
          lit=hue*(diffuse+.172)+(.026*edge+.031*reflection)*sqrt(hue);
        }
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}
