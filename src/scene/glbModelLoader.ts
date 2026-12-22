import * as THREE from "three";
import {
  GLTFLoader,
  type GLTF,
  type GLTFLoaderPlugin,
  type GLTFParser,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import getMaidenGlbBuffer from "../assets/models/chibi_maiden.glb?glb-bin";
import getNobleGlbBuffer from "../assets/models/chibi_noble.glb?glb-bin";
import getScholarGlbBuffer from "../assets/models/chibi_scholar.glb?glb-bin";

export interface CharacterGlbTemplate {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const WEBGL_MAG_FILTERS: Record<number, THREE.MagnificationTextureFilter> = {
  9728: THREE.NearestFilter,
  9729: THREE.LinearFilter,
};

const WEBGL_MIN_FILTERS: Record<number, THREE.MinificationTextureFilter> = {
  9728: THREE.NearestFilter,
  9729: THREE.LinearFilter,
  9984: THREE.NearestMipmapNearestFilter,
  9985: THREE.LinearMipmapNearestFilter,
  9986: THREE.NearestMipmapLinearFilter,
  9987: THREE.LinearMipmapLinearFilter,
};

const WEBGL_WRAPPINGS: Record<number, THREE.Wrapping> = {
  33071: THREE.ClampToEdgeWrapping,
  33648: THREE.MirroredRepeatWrapping,
  10497: THREE.RepeatWrapping,
};

function createCspSafeImageDecodePlugin(parser: GLTFParser): GLTFLoaderPlugin {
  return {
    name: "CSP_SAFE_IMAGE_DECODE",
    loadTexture(textureIndex: number): Promise<THREE.Texture> | null {
      const json = parser.json as {
        textures?: Array<{ source?: number; sampler?: number; name?: string }>;
        images?: Array<{ bufferView?: number; mimeType?: string; name?: string }>;
        samplers?: Array<{
          magFilter?: number;
          minFilter?: number;
          wrapS?: number;
          wrapT?: number;
        }>;
      };
      const textureDef = json.textures?.[textureIndex];
      if (!textureDef || textureDef.source === undefined) return null;
      const sourceDef = json.images?.[textureDef.source];
      if (!sourceDef || sourceDef.bufferView === undefined) return null;

      return parser.getDependency("bufferView", sourceDef.bufferView).then(async (rawBuffer: ArrayBuffer) => {
        let texture: THREE.Texture;

        if (typeof createImageBitmap === "function") {
          const bytes = new Uint8Array(rawBuffer);
          const blob = new Blob([bytes], { type: sourceDef.mimeType || "image/png" });
          const bitmap = await createImageBitmap(blob, {
            premultiplyAlpha: "none",
            colorSpaceConversion: "none",
          });
          texture = new THREE.Texture(bitmap);
          texture.colorSpace = THREE.SRGBColorSpace;
        } else {
          // Node / Vitest fallback where createImageBitmap is unavailable
          const fallback = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
          fallback.colorSpace = THREE.SRGBColorSpace;
          texture = fallback;
        }

        texture.flipY = false;
        texture.name = textureDef.name || sourceDef.name || "";

        const sampler =
          textureDef.sampler !== undefined ? json.samplers?.[textureDef.sampler] ?? {} : {};
        texture.magFilter =
          (sampler.magFilter && WEBGL_MAG_FILTERS[sampler.magFilter]) || THREE.LinearFilter;
        const minFilter =
          (sampler.minFilter && WEBGL_MIN_FILTERS[sampler.minFilter]) ||
          THREE.LinearMipmapLinearFilter;
        texture.minFilter = minFilter;
        texture.wrapS = (sampler.wrapS && WEBGL_WRAPPINGS[sampler.wrapS]) || THREE.RepeatWrapping;
        texture.wrapT = (sampler.wrapT && WEBGL_WRAPPINGS[sampler.wrapT]) || THREE.RepeatWrapping;
        texture.generateMipmaps =
          minFilter !== THREE.NearestFilter && minFilter !== THREE.LinearFilter;
        texture.needsUpdate = true;

        parser.associations.set(texture, { textures: textureIndex });
        return texture;
      });
    },
  };
}

export function createCspSafeGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.register((parser) => createCspSafeImageDecodePlugin(parser));
  return loader;
}

let scholarTemplate: CharacterGlbTemplate | null = null;
let maidenTemplate: CharacterGlbTemplate | null = null;
let nobleTemplate: CharacterGlbTemplate | null = null;
let preloadPromise: Promise<void> | null = null;

function toTemplate(gltf: GLTF): CharacterGlbTemplate {
  return {
    scene: gltf.scene,
    animations: gltf.animations,
  };
}

export async function preloadSanctuaryCharacterGlbs(): Promise<void> {
  if (scholarTemplate && maidenTemplate && nobleTemplate) return;
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    const loader = createCspSafeGltfLoader();
    const [scholarGltf, maidenGltf, nobleGltf] = await Promise.all([
      loader.parseAsync(getScholarGlbBuffer(), ""),
      loader.parseAsync(getMaidenGlbBuffer(), ""),
      loader.parseAsync(getNobleGlbBuffer(), ""),
    ]);
    scholarTemplate = toTemplate(scholarGltf);
    maidenTemplate = toTemplate(maidenGltf);
    nobleTemplate = toTemplate(nobleGltf);
  })();

  try {
    await preloadPromise;
  } catch (err) {
    preloadPromise = null;
    throw err;
  }
}

export function isCharacterGlbsReady(): boolean {
  return Boolean(scholarTemplate && maidenTemplate && nobleTemplate);
}

export function getScholarGlbTemplate(): CharacterGlbTemplate | null {
  return scholarTemplate;
}

export function getMaidenGlbTemplate(): CharacterGlbTemplate | null {
  return maidenTemplate;
}

export function getNobleGlbTemplate(): CharacterGlbTemplate | null {
  return nobleTemplate;
}
