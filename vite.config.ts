import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

const GLB_BIN_SUFFIX = ".glb?glb-bin";
const GLB_BIN_VIRTUAL_PREFIX = "\0glb-bin:";

export function glbBinaryPlugin(): Plugin {
  return {
    name: "yonghe-glb-binary-plugin",
    enforce: "pre",
    resolveId(source, importer) {
      if (!source.endsWith(GLB_BIN_SUFFIX)) return null;
      const cleanRel = source.slice(0, -"?glb-bin".length);
      const absPath = importer ? resolve(dirname(importer), cleanRel) : resolve(cleanRel);
      return `${GLB_BIN_VIRTUAL_PREFIX}${absPath}`;
    },
    load(id) {
      if (!id.startsWith(GLB_BIN_VIRTUAL_PREFIX)) return null;
      const filePath = id.slice(GLB_BIN_VIRTUAL_PREFIX.length);
      const b64 = readFileSync(filePath).toString("base64");
      return [
        `const B64 = ${JSON.stringify(b64)};`,
        "let cached = null;",
        "export default function getGlbBuffer() {",
        "  if (cached) return cached;",
        "  const bin = atob(B64);",
        "  const bytes = new Uint8Array(bin.length);",
        "  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);",
        "  cached = bytes.buffer;",
        "  return cached;",
        "}",
      ].join("\n");
    },
  };
}

export default defineConfig({
  base: "./",
  assetsInclude: ["**/visibility.bin"],
  plugins: [glbBinaryPlugin()],
  build: {
    target: "es2022",
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const palace=id.match(/\/assets\/palace\/([^/]+)\.webp/);
          if(palace) return "atelier-"+palace[1];
          const sanctum=id.match(/\/assets\/sanctum\/(sakyamuni|silk|torana|visibility|garden)\./);
          if (sanctum) return "studio-" + sanctum[1];
          if (id.startsWith(GLB_BIN_VIRTUAL_PREFIX) || id.includes(GLB_BIN_SUFFIX)) {
            return "glb-models";
          }
          if (id.includes("node_modules/three")) {
            return "three-vendor";
          }
          return undefined;
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5190,
  },
  preview: {
    host: "127.0.0.1",
    port: 4190,
    strictPort: true,
  },
});
