// Two local visitors or a room of eight, six browser connections each. Request files
// actually referenced by this build. Check every asset body against dist.
import {styleAssets} from "../scripts/styleAssets.mjs";
import http from "node:http";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { strict as assert } from "node:assert";

const room = process.argv[2] === "--room";
const folder = process.argv[3] || "dist";
async function openRoom() {
  const server = spawn("python3", [join(folder, "..", "同網同遊.command"),"--test-loopback","--port","0","--no-open"], {
    stdio:["ignore","pipe","ignore"],
  });
  process.once("exit", () => { if (server.exitCode === null) server.kill("SIGTERM"); });
  server.unref();
  const timeout = setTimeout(() => server.kill("SIGTERM"), 9000);
  let output = "";
  for await (const data of server.stdout) {
    output += String(data);
    const endpoint = output.match(/Room: (http:\/\/127\.0\.0\.1:\d+\/)/);
    if (endpoint) { clearTimeout(timeout); return new URL(endpoint[1]); }
  }
  throw Error("Local room not available");
}
const base = room ? await openRoom() : new URL(process.argv[2] || "http://127.0.0.1:8820/");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");
let index = readFileSync(join(folder,"index.html"),"utf8");
if (room) index = index.replace("connect-src 'none'", "connect-src 'self'")
  .replace("<head>", '<head>\n    <meta name="yonghe-room" content="lan">');
const files = [{name:"",data:Buffer.from(index)}];
const assets = index.matchAll(/(?:href|src)="\.\/(assets\/[\w.-]+\.(?:js|css))"/g);
for (const name of ["arrival.jpg", ...Array.from(assets, match => match[1])]) {
  files.push({name, data:readFileSync(join(folder,name))});
}
assert(files.length >= 9);
// The casting thread is a URL in the built entry, not a modulepreload.
// Exercise the same allow-list and byte comparison as for every other asset.
const entry=files.find(f=>f.name.match(/^assets\/index-.*\.js$/));
const carving=entry?.data.toString().match(/castingWorker-[\w-]+\.js/);
assert(carving,"Missing casting thread in the production entry");
const thread="assets/"+carving[0];
files.push({name:thread,data:readFileSync(join(folder,thread))});
// Both launchers and the distribution ship only entry files and the
// module graph. Catch sidecar resources even on an unvisited screen.
const served=new Set(files.map(f=>f.name));
for(const css of files.filter(f=>f.name.endsWith(".css"))){
  const here=new URL(css.name,base);
  for(const ref of styleAssets(css.data.toString())){
    if(/^data:image\//i.test(ref))continue;
    const url=new URL(ref,here);
    assert(url.origin===base.origin&&served.has(url.pathname.slice(1)),
      "Stylesheet refers outside the local package: "+ref.slice(0,92));
  }
}
const read = (file,agent) => new Promise(resolve => {
  const finish = reason => resolve(reason || "");
  const request = http.get(new URL(file.name,base),{agent,timeout:5000}, response => {
    const chunks = [];
    response.on("data", c => chunks.push(c));
    response.on("error", error => finish(error.code || "response"));
    response.on("end", () => finish(response.statusCode === 200 && file.data.equals(Buffer.concat(chunks)) ? "" : "content"));
  });
  request.on("timeout", () => request.destroy(new Error("timeout")));
  request.on("error",error => finish(error.code || "timeout"));
});
const failures = {};
let count=0, slowest=0;
for (let i=0; i<8; i++) {
  const start=Date.now();
  await Promise.all(Array.from({length: room ? 8 : 2}, async () => {
    const agent = new http.Agent({keepAlive:true, maxSockets:6});
    try {
      const result = await Promise.all(files.map(file => read(file,agent)));
      count+=result.length;
      for (const reason of result) if (reason) failures[reason]=(failures[reason]||0)+1;
    } finally { agent.destroy(); }
  }));
  slowest=Math.max(slowest, Date.now()-start);
}
console.log("Read",count,"files",failures,"slowest paired opening",slowest,"ms");
assert.deepEqual(failures,{});
