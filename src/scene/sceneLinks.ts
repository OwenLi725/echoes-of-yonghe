import type {Camera,Object3D,Scene,WebGLRenderer} from "three";
type Context=WebGLRenderingContext|WebGL2RenderingContext;
const yieldTask=()=>new Promise<void>(resolve=>setTimeout(resolve,12));

// A completion flag is only a hint that LINK_STATUS can be read cheaply.
// On a busy shared GPU we have seen it stay false for over 35 seconds even
// though the program links successfully. Limit the wait for that hint, then
// check the result itself. Never leave a polling task behind after disposal.
export function checkLink(gl:Context,program:WebGLProgram){
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    throw new Error(gl.getProgramInfoLog(program)||"Scene program failed to link");
  }
}

export function linkScene(renderer:WebGLRenderer,root:Object3D,camera:Camera,scene?:Scene){
  const gl=renderer.getContext();
  const parallel=gl.getExtension("KHR_parallel_shader_compile");
  const existing=new Set(renderer.info.programs);
  renderer.compile(root,camera,scene);
  const links:WebGLProgram[]=[];
  for(const entry of renderer.info.programs??[]){
    if(!existing.has(entry))links.push(entry.program as WebGLProgram);
  }
  if(links.length)gl.flush();
  const deadline=performance.now()+576;
  // The caller can build the local wardrobes while the driver runs.
  return async()=>{
    let yieldAt=performance.now()+12;
    while(links.length){
      if(gl.isContextLost())throw new Error("Graphics context lost during scene preparation");
      const last=links[links.length-1];
      if(parallel&&performance.now()<deadline&&!gl.getProgramParameter(last,parallel.COMPLETION_STATUS_KHR)){
        await yieldTask();
        yieldAt=performance.now()+12;
        continue;
      }
      checkLink(gl,last);
      links.pop();
      if(links.length&&performance.now()>=yieldAt){
        await yieldTask();
        yieldAt=performance.now()+12;
      }
    }
  };
}
