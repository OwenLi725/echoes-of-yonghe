// The gate can pass between the shoulder and a cheek, or the end of a
// tail. In this narrow band only, keep the same framing and depth order
// as the near surface approaches the lens. Sunlight uses a separate pass.
export const foldAtDoor=`
  {
    float w=gl_Position.w;
    if(w>0. && gl_Position.z<-.967*w && projectionMatrix[2].w<-.99){
      float lean=projectionMatrix[1].z;
      float aim=projectionMatrix[2].z-1.;
      // An upright cut is anchored at the feet. A reflection uses the
      // level surface of the pond instead, with its normal pointing up.
      float vertical=lean*viewMatrix[1].y+aim*viewMatrix[1].z;
      if(vertical<0. && (abs(lean)>.00001 || projectionMatrix[3].z<-.502)){
        float a=-.967-gl_Position.z/w;
        gl_Position.z=w*(-.967-.032*a/(a+.032));
      }
    }
  }`;
export function frameFigure(vertex:string){
  return vertex.replace("#include <project_vertex>","#include <project_vertex>\n"+foldAtDoor);
}

// The floors meet across a seam at the lip of the river. Keep the
// ground, coping, water and bed in the same clip space. Interpolate
// their original depth across every triangle even behind the near plane.
export const apronVertex=`
  {
    apronDepth=gl_Position.z;
    float bias=projectionMatrix[1].z;
    float slope=projectionMatrix[2].z-1.;
    float vertical=bias*viewMatrix[1].y+slope*viewMatrix[1].z;
    if(projectionMatrix[2].w<-.99 && vertical<0. &&
       (abs(bias)>.00001 || projectionMatrix[3].z<-.502)){
      gl_Position.z=-.979*gl_Position.w-.00468;
    }
  }`;
export const apronDepth=`gl_FragDepth=max(gl_FragCoord.z,.5+.5*apronDepth*gl_FragCoord.w);`;
