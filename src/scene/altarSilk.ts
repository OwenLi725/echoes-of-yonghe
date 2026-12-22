import * as THREE from "three";

/** Silk ground with embroidered lotus rosettes, gilt stems and a repeating key border. */
export function altarSilk(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 1024;
  const c = canvas.getContext("2d")!;
  const ground = c.createLinearGradient(0,0,512,0);
  for (const [i, tone] of ["#072c36", "#197269", "#103e4d", "#295664", "#113b4d", "#17655d", "#06282e"].entries()) {
    ground.addColorStop(i/6, tone);
  }
  c.fillStyle = ground;
  c.fillRect(0,0,512,1024);
  c.lineJoin = c.lineCap = "round";
  c.strokeStyle = "#de9939";
  for (let j=0;j<12;j++){
    for (let i=0;i<8;i++) {
      c.save(); c.translate(i*72+(j%2)*36,48+j*84);
      c.strokeStyle = "rgba(243,195,111,.17)";
      c.stroke(new Path2D("M0 -41 L35 0 L0 41 L-35 0 Z"));
      c.restore();
    }
  }
  for (const y of [263, 760]) {
    c.save(); c.translate(256, y);
    for (const sx of [-1,1]) for (const sy of [-1,1]){
      c.save(); c.scale(sx,sy);
      c.strokeStyle = "#e6b364";
      c.lineWidth = 5;
      c.stroke(new Path2D("M0 222 C0 138 160 201 145 106 C129 45 63 154 123 140"));
      c.fillStyle = "#7ebb89";
      const leaf = new Path2D("M57 180 Q70 229 118 208 Q115 166 57 180 Z");
      c.fill(leaf); c.stroke(leaf);
      c.restore();
    }
    for (let ring = 0; ring < 2; ring++) {
      c.rotate(Math.PI/12);
      for (let i=0; i<12; i++) {
        c.rotate(Math.PI/6);
        const petal = new Path2D("M0 0 Q-52 -71 0 -130 Q52 -71 0 0");
        c.fillStyle = ring ? "#dc7132" : "#a23030";
        c.strokeStyle = "#ffd779";
        c.lineWidth = 5;
        c.fill(petal); c.stroke(petal);
      }
      c.scale(0.63,0.63);
    }
    c.beginPath(); c.arc(0,0,67,0,2*Math.PI);
    c.fillStyle = "#fac459"; c.fill();
    c.restore();
  }
  for (const sx of [-1,1]) {
    c.save(); c.translate(sx === 1 ? 0 : 512,0); c.scale(sx,1);
    c.fillStyle="#771c22"; c.fillRect(0,0,74,1024);
    c.strokeStyle="#f0bb56"; c.lineWidth=6;
    for(let y=0;y<1024;y+=64) {
      c.save(); c.translate(10,y);
      c.stroke(new Path2D("M 50 0 H 3 V 52 H 46 V 13 H 17 V 38 H 32 V 26"));
      c.restore();
    }
    c.fillStyle="#fcd981"; c.fillRect(68,0,8,1024);
    c.fillRect(85,0,3,1024);
    c.restore();
  }
  c.fillStyle = "rgba(255,228,135,.07)";
  for(let y=0; y<1024; y+=4) c.fillRect(0,y,512,1);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
