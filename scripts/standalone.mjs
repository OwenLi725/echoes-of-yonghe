// Rebundle the same checked production entry in one offline HTML file.
// No CDN, runtime loader, iframe, server, or exception for unsafe scripts.
import {styleAssets} from "./styleAssets.mjs";
import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { resolve } from "node:path";

const source = resolve("dist");
const html = await readFile(resolve(source, "index.html"),"utf8");
const js = html.match(/<script[^>]* src="([^"]+)"/)?.[1];
const css = html.match(/rel="stylesheet"[^>]* href="([^"]+)"/)?.[1];
assert.ok(js && css);
const output = await build({
  configFile:false, publicDir:false,
  build:{
    lib:{entry:resolve(source,js),formats:["es"]},
    write:false,target:"es2022",minify:false,reportCompressedSize:false,chunkSizeWarningLimit:4000
  }
});
const chunks = (Array.isArray(output)?output:[output]).flatMap(part=>part.output);
assert.equal(chunks.length,1,"standalone output must contain a single module");
const chunk=chunks[0];
assert.ok(chunk.type==="chunk" && !chunk.imports.length && !chunk.dynamicImports.length);
// Keep the worker inside the hash-protected ES module. Its complete
// contents come from the same build as the page, including its notices.
const entry=await readFile(resolve(source,js),"utf8");
const cast=entry.match(/castingWorker-[\w-]+\.js/)?.[0];
assert.ok(cast,"An offline build needs the compiled casting thread");
const worker=await readFile(resolve(source,"assets",cast),"utf8");
assert.ok(/^\(function\s*\(\)\s*\{/.test(worker.trim()),"The worker needs a self-contained classic script");
assert.ok(!/\b(?:importScripts|import\s*\()/.test(worker),"Worker must be self-contained");
// The library pass embeds this exact asset as a data URL. Reuse its
// bytes in the file branch and remove the now redundant URL payload.
const uri="data:text/javascript;base64,"+Buffer.from(worker).toString("base64");
assert.equal(chunk.code.split(uri).length,2,"Casting bytes differ between the web and offline paths");
assert.equal(chunk.code.split("import.meta.yongheCasting").length,2,"Missing or repeated worker entry");
const jsBody=chunk.code.replace(uri,"").replace("import.meta.yongheCasting",()=>JSON.stringify(worker))
  .replace(/<\/script/gi,"<\\/script").replace(/\r\n?/g,"\n");
const hash=createHash("sha256").update(jsBody).digest("base64");
const jpg=await readFile(resolve(source,"arrival.jpg"));
const styles=(await readFile(resolve(source,css),"utf8"))
  .replace(/url\(["']?(?:\.\.?\/|\/)?arrival\.jpg["']?\)/g,()=>`url("data:image/jpeg;base64,${jpg.toString("base64")}")`);
assert.ok(styles.includes("data:image/jpeg;base64,"));
assert.ok(!styles.includes("arrival.jpg"));
// A physical image path resolves beside the HTML in file mode. Fail
// during assembly if even an unopened panel would have missing art.
for(const ref of styleAssets(styles)){
  assert.ok(/^data:image\//i.test(ref),"Unbundled image in offline styles: "+ref.slice(0,92));
}
const notice=(await readFile("THIRD_PARTY.txt","utf8")).replaceAll("--","—");
const page=html.replace(/ *<link rel="modulepreload"[^>]+>\n/g,"")
  .replace("script-src 'self'",`script-src 'sha256-${hash}'; worker-src blob:`)
  .replace(/<script [^>]*><\/script>/,() => `<script type="module">${jsBody}</script>`)
  .replace(/<link rel="stylesheet"[^>]+>/,()=>`<style>${styles}</style>`)
  .replace("</body>",()=>`<!--\n${notice}\n-->\n  </body>`);
assert.ok(page.includes(`script-src 'sha256-${hash}'; worker-src blob:;`)&&page.includes("connect-src 'none'"),
  "The offline page needs hash-locked scripts, a bundled worker and no external connections");
const dir=resolve("standalone");
await mkdir(dir,{recursive:true});
await writeFile(resolve(dir,"雍和拾音.html"),page);
console.log(`Wrote ${Buffer.byteLength(page)} bytes with the installed Three.js notice.`);
