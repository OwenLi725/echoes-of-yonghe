import {
  WORLD_BOUNDS,
  type AvatarAction,
  type AvatarPublicLook,
  type RitualStage,
} from "../types/sanctuary";
import { isValidPublicLook, publicLooksEqual } from "./avatarStudio";

export const POSE_CHANNEL_PREFIX = "yonghe.sanctuary.pose.v1:";
export const MEMBERSHIP_CHANNEL_PREFIX = "yonghe.sanctuary.member.v1:";
export const POSE_THROTTLE_MS = 70;
export const POSE_HEARTBEAT_MS = 3500;
export const POSE_TTL_MS = 40000;
export const POSE_INTERP_MS = 70;

export const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const ALLOWED_POSE_ACTIONS: ReadonlySet<AvatarAction> = new Set([
  "still",
  "walking",
  "taking",
  "lighting",
  "offering",
  "bowing",
  "greeting",
  "petting",
  "releasing",
  "spinning",
  "chanting",
  "woodfish",
  "sitting",
]);

export const ALLOWED_RITUAL_STAGES: ReadonlySet<RitualStage> = new Set([
  "empty",
  "unlit",
  "lit",
]);

export interface BroadcastChannelLike {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(message: unknown): void;
  close(): void;
}

export type BroadcastChannelConstructor = new (name: string) => BroadcastChannelLike;

export interface PoseBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PoseSnapshot {
  x: number;
  z: number;
  face: number;
  action: AvatarAction;
  stage: RitualStage;
  look?: AvatarPublicLook;
}

export interface PosePacket extends PoseSnapshot {
  type: "pose";
  presenceId: string;
  seq: number;
}

export interface HelloPacket {
  type: "hello";
  presenceId: string;
  seq: number;
}

export interface LeavePacket {
  type: "leave";
  presenceId: string;
  seq: number;
}

export interface RemotePeerPose {
  presenceId: string;
  x: number;
  z: number;
  face: number;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  seq: number;
  receivedAt: number;
  action: AvatarAction;
  lastAction: AvatarAction;
  bowing: boolean;
  stage: RitualStage;
  look?: AvatarPublicLook;
}

export interface PresenceSyncOptions {
  poseRoom?: string;
  selfPresenceId?: string;
  bounds?: PoseBounds;
  BroadcastChannel?: BroadcastChannelConstructor;
  now?: () => number;
  onRemoteOffer?: (presenceId: string) => void;
  onPeerSnapshot?: () => PoseSnapshot | null;
  onPeersChange?: (peers: RemotePeerPose[]) => void;
}

export interface PresenceSyncController {
  readonly presenceId: string;
  sendPose(snapshot: PoseSnapshot, force?: boolean): boolean;
  requestPoses(): void;
  receiveMessage(data: unknown, receivedNow?: number): void;
  interpolatePeers(now?: number, reducedMotion?: boolean): RemotePeerPose[];
  pruneExpired(now?: number): boolean;
  getPeers(): RemotePeerPose[];
  close(): void;
}

const REQUIRED_POSE_PACKET_KEYS = [
  "type",
  "presenceId",
  "seq",
  "x",
  "z",
  "face",
  "action",
  "stage",
] as const;

const ALLOWED_POSE_PACKET_KEY_SET: ReadonlySet<string> = new Set([
  ...REQUIRED_POSE_PACKET_KEYS,
  "look",
]);

const HELLO_OR_LEAVE_KEYS = ["type", "presenceId", "seq"] as const;

function hasForbiddenKeys(obj: object): boolean {
  return (
    Object.hasOwn(obj, "__proto__") ||
    Object.hasOwn(obj, "constructor") ||
    Object.hasOwn(obj, "prototype")
  );
}

export function generateEphemeralPresenceId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function isValidPosePacket(
  data: unknown,
  bounds: PoseBounds = WORLD_BOUNDS,
): data is PosePacket {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  if (hasForbiddenKeys(data)) return false;
  const candidate = data as Record<string, unknown>;
  const ownKeys = Object.keys(candidate);
  if (
    ownKeys.length !== REQUIRED_POSE_PACKET_KEYS.length &&
    ownKeys.length !== REQUIRED_POSE_PACKET_KEYS.length + 1
  ) {
    return false;
  }
  if (!REQUIRED_POSE_PACKET_KEYS.every((key) => Object.hasOwn(candidate, key))) {
    return false;
  }
  if (!ownKeys.every((key) => ALLOWED_POSE_PACKET_KEY_SET.has(key))) {
    return false;
  }
  if ("look" in candidate) {
    if (!Object.hasOwn(candidate, "look") || !isValidPublicLook(candidate.look)) {
      return false;
    }
  }
  if (candidate.type !== "pose") return false;
  if (typeof candidate.presenceId !== "string" || !UUID_V4_REGEX.test(candidate.presenceId)) {
    return false;
  }
  if (
    typeof candidate.seq !== "number" ||
    !Number.isSafeInteger(candidate.seq) ||
    candidate.seq < 1
  ) {
    return false;
  }
  if (
    typeof candidate.x !== "number" ||
    !Number.isFinite(candidate.x) ||
    candidate.x < bounds.minX ||
    candidate.x > bounds.maxX
  ) {
    return false;
  }
  if (
    typeof candidate.z !== "number" ||
    !Number.isFinite(candidate.z) ||
    candidate.z < bounds.minZ ||
    candidate.z > bounds.maxZ
  ) {
    return false;
  }
  if (
    typeof candidate.face !== "number" ||
    !Number.isFinite(candidate.face) ||
    Math.abs(candidate.face) > 3.142
  ) {
    return false;
  }
  if (
    typeof candidate.action !== "string" ||
    !ALLOWED_POSE_ACTIONS.has(candidate.action as AvatarAction)
  ) {
    return false;
  }
  if (
    typeof candidate.stage !== "string" ||
    !ALLOWED_RITUAL_STAGES.has(candidate.stage as RitualStage)
  ) {
    return false;
  }
  return true;
}

export function isValidHelloOrLeavePacket(
  data: unknown,
): data is HelloPacket | LeavePacket {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  if (hasForbiddenKeys(data)) return false;
  const candidate = data as Record<string, unknown>;
  const ownKeys = Object.keys(candidate);
  if (ownKeys.length !== HELLO_OR_LEAVE_KEYS.length) return false;
  if (!HELLO_OR_LEAVE_KEYS.every((key) => Object.hasOwn(candidate, key))) {
    return false;
  }
  return (
    (candidate.type === "hello" || candidate.type === "leave") &&
    typeof candidate.presenceId === "string" &&
    UUID_V4_REGEX.test(candidate.presenceId) &&
    typeof candidate.seq === "number" &&
    Number.isSafeInteger(candidate.seq) &&
    candidate.seq >= 1
  );
}

/**
 * Ephemeral per-tab BroadcastChannel presence sync.
 * Transmits ONLY allowlisted `AvatarPublicLook` + pose coordinates.
 */
export function createPresenceSync(
  options: PresenceSyncOptions = {},
): PresenceSyncController {
  const poseRoom = options.poseRoom ?? "yonghe-sanctuary-main";
  const selfPresenceId = options.selfPresenceId ?? generateEphemeralPresenceId();
  const bounds = options.bounds ?? WORLD_BOUNDS;
  const { onRemoteOffer, onPeerSnapshot, onPeersChange } = options;

  if (!poseRoom.trim() || !UUID_V4_REGEX.test(selfPresenceId)) {
    throw new Error("無效的身姿同步房間或臨時訪客標識。");
  }

  const getNow = options.now ?? (() => Date.now());
  const ChannelCtor =
    options.BroadcastChannel ??
    (typeof globalThis !== "undefined"
      ? (globalThis.BroadcastChannel as unknown as BroadcastChannelConstructor | undefined)
      : undefined);

  let channel: BroadcastChannelLike | null = null;
  if (ChannelCtor) {
    try {
      channel = new ChannelCtor(`${POSE_CHANNEL_PREFIX}${poseRoom}`);
    } catch {
      channel = null;
    }
  }

  const peers = new Map<string, RemotePeerPose>();
  let sequence = 0;
  let lastSentAt = -Infinity;
  let lastSentAction: AvatarAction | null = null;
  let lastSentStage: RitualStage | null = null;
  let lastSentLook: AvatarPublicLook | undefined;
  let closed = false;

  function clampCoordinate(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) return (min + max) / 2;
    return Math.min(max, Math.max(min, value));
  }

  function normalizeFace(angle: number): number {
    if (!Number.isFinite(angle)) return 0;
    const twoPi = Math.PI * 2;
    const wrapped = ((((angle + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
    return wrapped === 0 ? 0 : wrapped;
  }

  function requestPoses(): void {
    if (closed || !channel) return;
    const packet: HelloPacket = {
      type: "hello",
      presenceId: selfPresenceId,
      seq: ++sequence,
    };
    channel.postMessage(packet);
  }

  function sendPose(snapshot: PoseSnapshot, force = false): boolean {
    if (closed || !channel) return false;
    if (
      !Number.isFinite(snapshot.x) ||
      !Number.isFinite(snapshot.z) ||
      !Number.isFinite(snapshot.face)
    ) {
      return false;
    }
    const validLook =
      snapshot.look && isValidPublicLook(snapshot.look)
        ? { ...snapshot.look }
        : undefined;

    const currentNow = getNow();
    const stateTransition =
      snapshot.action !== lastSentAction ||
      snapshot.stage !== lastSentStage ||
      !publicLooksEqual(validLook, lastSentLook);
    if (
      !force &&
      !stateTransition &&
      currentNow - lastSentAt < POSE_THROTTLE_MS
    ) {
      return false;
    }

    const packet: PosePacket = {
      type: "pose",
      presenceId: selfPresenceId,
      seq: ++sequence,
      x: clampCoordinate(snapshot.x, bounds.minX, bounds.maxX),
      z: clampCoordinate(snapshot.z, bounds.minZ, bounds.maxZ),
      face: normalizeFace(snapshot.face),
      action: snapshot.action,
      stage: snapshot.stage,
    };
    if (validLook) {
      packet.look = validLook;
    }

    lastSentAt = currentNow;
    lastSentAction = snapshot.action;
    lastSentStage = snapshot.stage;
    lastSentLook = validLook;
    channel.postMessage(packet);
    return true;
  }

  function receiveMessage(data: unknown, receivedNow = getNow()): void {
    if (closed) return;

    if (isValidHelloOrLeavePacket(data)) {
      if (data.presenceId === selfPresenceId) return;
      if (data.type === "leave") {
        if (peers.delete(data.presenceId)) {
          onPeersChange?.([...peers.values()]);
        }
        return;
      }
      const currentSnapshot = onPeerSnapshot?.();
      if (currentSnapshot) {
        sendPose(currentSnapshot, true);
      }
      return;
    }

    if (!isValidPosePacket(data, bounds)) return;
    if (data.presenceId === selfPresenceId) return;

    const prior = peers.get(data.presenceId);
    if (prior && data.seq <= prior.seq) return;

    const fromX = prior ? prior.x : data.x;
    const fromZ = prior ? prior.z : data.z;

    const nextPeer: RemotePeerPose = {
      presenceId: data.presenceId,
      x: fromX,
      z: fromZ,
      face: data.face,
      fromX,
      fromZ,
      toX: data.x,
      toZ: data.z,
      seq: data.seq,
      receivedAt: receivedNow,
      action: data.action,
      lastAction: data.action,
      bowing: data.action === "bowing",
      stage: data.stage,
      look: data.look ? { ...data.look } : prior?.look,
    };

    peers.set(data.presenceId, nextPeer);
    if (!prior) {
      onPeersChange?.([...peers.values()]);
    }

    if (prior && prior.lastAction !== "offering" && data.action === "offering") {
      onRemoteOffer?.(data.presenceId);
    }
  }

  function interpolatePeers(
    now = getNow(),
    reducedMotion = false,
  ): RemotePeerPose[] {
    for (const peer of peers.values()) {
      const elapsed = Math.max(0, now - peer.receivedAt);
      if (peer.action === "walking" && !reducedMotion) {
        const t = Math.min(1, elapsed / POSE_INTERP_MS);
        peer.x = peer.fromX + (peer.toX - peer.fromX) * t;
        peer.z = peer.fromZ + (peer.toZ - peer.fromZ) * t;
      } else {
        peer.x = peer.toX;
        peer.z = peer.toZ;
      }

      if (peer.action === "walking" && elapsed >= 550) {
        peer.action = "still";
      } else if (
        peer.action !== "still" &&
        peer.action !== "walking" &&
        peer.action !== "chanting" &&
        elapsed >= 1800
      ) {
        peer.action = "still";
        peer.bowing = false;
      }
    }
    return [...peers.values()];
  }

  function pruneExpired(now = getNow()): boolean {
    let removed = false;
    for (const [id, peer] of peers) {
      if (now - peer.receivedAt >= POSE_TTL_MS) {
        peers.delete(id);
        removed = true;
      }
    }
    if (removed) {
      onPeersChange?.([...peers.values()]);
    }
    return removed;
  }

  if (channel) {
    channel.onmessage = (event) => receiveMessage(event.data);
  }

  return {
    presenceId: selfPresenceId,
    sendPose,
    requestPoses,
    receiveMessage,
    interpolatePeers,
    pruneExpired,
    getPeers: () => [...peers.values()],
    close(): void {
      if (closed) return;
      closed = true;
      if (channel) {
        try {
          channel.postMessage({
            type: "leave",
            presenceId: selfPresenceId,
            seq: ++sequence,
          } satisfies LeavePacket);
        } catch {
          // ignore
        }
        channel.close();
      }
      peers.clear();
    },
  };
}
