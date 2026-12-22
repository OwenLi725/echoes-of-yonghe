/// <reference types="vite/client" />

declare module "*.glb?glb-bin" {
  const getGlbBuffer: () => ArrayBuffer;
  export default getGlbBuffer;
}
declare module "*.bin?url&inline" {
  const dataUri: string;
  export default dataUri;
}
