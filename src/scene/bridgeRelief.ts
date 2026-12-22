import * as THREE from "three";
import { BRIDGE_BOUNDS } from "../world/worldLayout";

/** A continuous deck prevents coplanar seams at the crest. Panels share the
 * exact same arch as the stone posts. They leave the edge of each approach open. */
export function bridgeReliefGeometry(marble: THREE.BufferGeometry[]) {
  const {minX, maxX, minZ, maxZ, peakY} = BRIDGE_BOUNDS;
  const width = maxX - minX;
  const pos: number[] = [], uv: number[] = [], indices: number[] = [];
  const profile = (t: number) => new THREE.Vector3(0, Math.sin(t * Math.PI) * peakY, minZ + t * (maxZ - minZ));
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3,
    u: number, lo: number, hi: number) => {
    const base = pos.length / 3;
    for (const v of [a,b,c,d]) pos.push(v.x,v.y,v.z);
    uv.push(0, lo, u, lo, u, hi, 0, hi);
    indices.push(base, base+1, base+2, base, base+2, base+3);
  };
  for (let i = 0; i < 24; i++) {
    const a = profile(i/24); a.y += 0.043;
    const b = profile((i+1)/24); b.y += 0.043;
    quad(b.clone().setX(minX+0.26), b.clone().setX(maxX-0.26),
      a.clone().setX(maxX-0.26), a.clone().setX(minX+0.26), 5, 0.501, 0.999);
  }
  for (let i = 0; i < 10; i++) {
    const a = profile(i/10), b = profile((i+1)/10);
    const center = a.clone().lerp(b, 0.5);
    const slope = -Math.atan2(b.y-a.y,b.z-a.z);
    const length = a.distanceTo(b);
    for (const hand of [-1, 1]) {
      const x = hand * width * 0.47;
      for (const [h, rise, w] of [[0.35, 0.08, 0.20], [0.52, 0.34, 0.115], [0.70, 0.07, 0.18], [0.78, 0.10, 0.23]]) {
        marble.push(new THREE.BoxGeometry(w,rise,length-0.05).rotateX(slope)
          .translate(x, center.y+h, center.z));
      }
      for (const s of [-1,1]) {
        const xx = x + s*0.061;
        const left = (s > 0 ? b : a).clone().lerp(center, 0.14);
        const right = (s > 0 ? a : b).clone().lerp(center, 0.14);
        const corner = (pt: THREE.Vector3, h: number) => new THREE.Vector3(xx, pt.y+h, pt.z);
        quad(corner(left,0.39),corner(right,0.39),corner(right,0.67),corner(left,0.67),1,0.001,0.499);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
