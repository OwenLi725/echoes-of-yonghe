import {mainRoof,tileLevel} from "./roofProfile";
import {mount,train,setRoof,type RidgeMark} from "./atelier/ridgeMarks";
import * as THREE from "three";

/** The tile fields, upturned fascia, saddles and hip guardians share a single roof profile. */
type Parts = THREE.BufferGeometry[];
type Face = 0 | 1 | 2 | 3;
const sides: Face[] = [0, 1, 2, 3];

export function createCurvedRoofGeometry(
  width: number,
  depth: number,
  height: number,
  flare = 0.55,
  across = 16,
  rows = 9,
  ridge = Math.max(width * 0.18, (width - depth * 0.83) / 2),
  trim?: Parts,
  gilt?: Parts,
  guards = true,
  openSoffit = 0,
  marks?: RidgeMark[],
  shoulder = 0,
): THREE.BufferGeometry {
  const w = width / 2;
  const d = depth / 2;
  const skirt = Math.min(0.27, height * 0.17);
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  const end = (face: Face, u: number, t: number) => {
    // On a hip-and-gable the front slope continues uninterrupted from
    // the crown. Each short slope begins at the horizontal gable ridge.
    const row=face%2 ? shoulder+t*(rows-shoulder) : t*rows;
    const run=Math.max(0,(row-shoulder)/(rows-shoulder));
    const x = ridge + (w - ridge) * run;
    const z = d * row/rows;
    const y = tileLevel(height,flare,row/rows,u);
    switch (face) {
      case 0: return new THREE.Vector3(x * u, y, z);
      case 1: return new THREE.Vector3(x, y, -z * u);
      case 2: return new THREE.Vector3(-x * u, y, -z);
      case 3: return new THREE.Vector3(-x, y, z * u);
    }
  };

  const courses = (span:number) => 2 * Math.max(2, Math.round(span / .18));
  // Independent tangent frames keep rows of barrel tiles vertical on all four pitches.
  // The map holds 24 tiles and has a repeat of three. Target one tile per 18 cm.
  for (const face of sides) {
    const start = positions.length / 3;
    const span = face % 2 ? d : w;
    const cycle = guards ? courses(span) / (144 * span) : 1 / 12.96;
    const n = face % 2 ? Math.max(6, Math.round(across * Math.min(d / w, 1))) : across;
    const steps=face%2?rows-shoulder:rows;
    for (let j = 0; j <= steps; j++) {
      for (let i = 0; i <= n; i++) {
        const p = end(face, 2 * i / n - 1, j / steps);
        positions.push(p.x, p.y, p.z);
        uv.push(0.5 + (face % 2 ? p.z : p.x) * cycle, 0.001 + 0.998 * (steps-j) / rows);
        if (j === steps || i === n) continue;
        const a = start + j * (n + 1) + i, b = a + n + 1;
        // Only hips without a gable taper to a single point.
        index.push(a, b, b + 1);
        if (j || shoulder || face % 2 === 0) index.push(a, b + 1, a + 1);
      }
    }
  }
  const top = new THREE.BufferGeometry();
  top.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  top.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  top.setIndex(index);
  top.computeVertexNormals();
  if (!trim || !gilt) return top;

  // The underside is dark lacquer, hemmed in green and two narrow lines of gold.
  // All inlaid bands, soffits and exposed end grain share one colour batch.
  const lines: number[] = [], colors: number[] = [];
  const color = (s: string) => new THREE.Color(s);
  const panels = [
    [0, -0.27, color("#d59637")],
    [-0.27, -0.45, color("#643323")],
    [-0.45, -0.86, color("#128578")],
    [-0.86, -1, color("#f4c45e")],
  ] as const;
  const soot = color("#512927");
  const paint = (tint: THREE.Color, ...points: THREE.Vector3[]) => {
    for (const p of points) {
      lines.push(p.x, p.y, p.z);
      colors.push(tint.r, tint.g, tint.b);
    }
  };
  const lip = (p: THREE.Vector3, f: number) => new THREE.Vector3(p.x, p.y + f * skirt, p.z);
  for (const face of sides) {
    const n = face % 2 ? Math.max(6, Math.round(across * Math.min(d / w, 1))) : across;
    for (let i = 0; i < n; i++) {
      const a = end(face, 2 * i / n - 1, 1), b = end(face, 2 * (i+1) / n - 1, 1);
      for (const [hi, lo, tint] of panels) {
        paint(tint, lip(a, lo), lip(b, lo), lip(a, hi), lip(a, hi), lip(b, lo), lip(b, hi));
      }
      if(openSoffit){
        // A furnished hall has a separate coffered ceiling. Only the
        // overhanging eave needs a soffit, or the ceiling is hidden.
        const inner=(p:THREE.Vector3)=>new THREE.Vector3(p.x*openSoffit,-skirt,p.z*openSoffit);
        const x=lip(b,-1),y=lip(a,-1);
        paint(soot,x,y,inner(a),x,inner(a),inner(b));
      }else paint(soot,lip(b,-1),lip(a,-1),new THREE.Vector3(0,-skirt,0));
    }
    if (marks && guards) {
      // The material has one raised course per tile. End every rib with
      // a dragon, and every open channel between ribs with a pointed pan.
      // Interpolate on the tessellated fascia, including the end segments.
      const span = face % 2 ? d : w, count = courses(span);
      const yaw = face * Math.PI / 2, section = 2 * span / count;
      for (let i = 1; i < count * 2; i++) {
        const u = i * .5 / count, k = Math.floor(u*n);
        const a = end(face, 2 * k / n - 1, 1);
        const b = end(face, 2 * (k+1) / n - 1, 1);
        const p = a.lerp(b, u*n-k);
        mount(marks, i%2 ? "eave" : "drip", p.x, p.y, p.z, yaw, section);
      }
    }
  }
  const edge = new THREE.BufferGeometry();
  edge.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
  edge.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  edge.computeVertexNormals();
  trim.push(edge);

  const r = Math.min(0.115, height * 0.065);
  // Allow a separate ceiling below an exposed crown.
  if (!openSoffit || shoulder) {
    gilt.push(
      new THREE.BoxGeometry(ridge * 2, 1.65 * r, 2 * r).translate(0, height + 0.38 * r, 0),
      new THREE.CylinderGeometry(0.62 * r, 0.62 * r, ridge * 2, 10).rotateZ(Math.PI / 2).translate(0, height + 1.3 * r, 0),
    );
    // The tiny hoods on individual posts end inside the next roof.
    if (marks && (guards || height>=1)) for (const sign of [-1, 1]) {
      mount(marks,"chiwen",sign*ridge,height,0,-sign*Math.PI/2,r*(width>10?10.16:8.36));
    }
  }
  for (const face of sides) {
    const n=rows-shoulder;
    if (shoulder && face%2===0) {
      // Four descending ridges stop at the two panels above the flank roofs.
      for(const sign of [-1,1]){
        const edge=Array.from({length:shoulder+1},(_,i)=>end(face,sign,i/rows));
        gilt.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge),shoulder*2,r,10,false));
      }
    }
    const outline = Array.from({length:n+1}, (_, i) =>
      end(face, 1, face%2?i/n:(shoulder+i)/rows));
    const curve = new THREE.CatmullRomCurve3(outline);
    gilt.push(new THREE.TubeGeometry(curve, 2 * rows, 0.8 * r, 6, false));
    if (!guards || !marks) continue;
    const count=width>17 ? 7 : 3;
    train(marks, t=>{
      const p=curve.getPoint(t);
      return [p.x,p.y+r*.909,p.z];
    }, shoulder ? .218 : openSoffit ? .659 : .267, r*4.867, count);
  }
  return top;
}

/** Add to the owner's matching batches, so the entire trim dissolves with its hall. */
export function placePalaceRoof(
  roofs: Parts, trim: Parts, gilt: Parts, x: number, y: number, z: number,
  w: number, d: number, h: number, flare: number, ridge: number, guards = true, openSoffit = 0,
  marks?:RidgeMark[],shoulder = 0,
) {
  const startTrim = trim.length, startGilt = gilt.length,first = marks?.length ?? 0;
  const geo = createCurvedRoofGeometry(w, d, h, flare,
    shoulder?mainRoof.across:guards ? 24 : 12,shoulder?mainRoof.steps:guards ? 12 : 8,
    ridge, trim, gilt, guards, openSoffit, marks,shoulder);
  if(marks)setRoof(marks,first,new THREE.Matrix4(),x,y,z);
  roofs.push(geo.translate(x, y, z));
  for (let i = startTrim; i < trim.length; i++) trim[i].translate(x, y, z);
  for (let i = startGilt; i < gilt.length; i++) gilt[i].translate(x, y, z);
}
