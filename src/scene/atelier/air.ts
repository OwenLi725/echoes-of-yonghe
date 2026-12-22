// Share the first clear stretch with the courtyard tiles. Blend in
// pigment space so a small dark lock of hair, robe or paw remains
// distinguishable from the ground in morning light and first snow.
export function walkingAir(sky:string,density:string){
  return `
    {
      float path=max(0.,length(vViewPosition)-9.);
      if(path>0.){
        float veil=min(.84,1.-exp(-path*${density}*.819));
        vec3 ink=sqrt(max(outgoingLight,vec3(0.)));
        vec3 wash=mix(ink,sqrt(${sky}),veil);
        outgoingLight=mix(wash*wash,mix(outgoingLight,${sky},veil),.243);
      }
    }`;
}
