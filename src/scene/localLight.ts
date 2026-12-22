import {ShaderChunk} from "three";

// Each lantern has a finite radius. In Three's standard material the
// falloff is exactly zero outside this sphere, but the full diffuse
// and specular terms are still evaluated for each of the eight lamps.
// Keep the stock code for every surface within range, and for lights
// with unlimited reach. A small margin covers float rounding at the edge.
const chunk=ShaderChunk.lights_fragment_begin;
const lamp=chunk.indexOf("getPointLightInfo( pointLight,");
const direct=chunk.indexOf("RE_Direct( directLight,",lamp);
const end=chunk.indexOf(";",direct)+1;
const last=chunk.indexOf("#pragma unroll_loop_end",lamp);
const bounded=lamp>=0&&direct>lamp&&end>direct&&end<last?
  chunk.slice(0,lamp)+`
    if (pointLight.distance <= 0. ||
        dot(pointLight.position - geometryPosition,pointLight.position - geometryPosition)
          <= pointLight.distance * pointLight.distance * 1.0001) {
      ${chunk.slice(lamp,end)}
    }
  `+chunk.slice(end):chunk;

// Apply only to our lit finishes. Other scenes, global Three chunks
// and the program cache remain independent.
export function localLight(shader:{fragmentShader:string}){
  shader.fragmentShader=shader.fragmentShader.replace("#include <lights_fragment_begin>",bounded);
}
