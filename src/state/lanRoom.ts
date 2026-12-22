import {
  isValidHelloOrLeavePacket,
  isValidPosePacket,
  type BroadcastChannelConstructor,
  type BroadcastChannelLike,
  type PosePacket,
} from "./presenceSync";

const ENDPOINT = "/room/pose";
const ROOM_SIZE = 8;
type ConnectionStatus = "online" | "offline" | "full" | "closed";

/**
 * One trusted local network, one room. The regular build has no opt-in marker
 * and retains connect-src 'none' and the browser's original BroadcastChannel.
 */
export function roomOptions(onJoin?: (peers: readonly PosePacket[]) => void): { BroadcastChannel?: BroadcastChannelConstructor } {
  if (typeof document === "undefined" ||
      !document.querySelector('meta[name="yonghe-room"][content="lan"]')) return {};
  return { BroadcastChannel: class extends LocalRoom {
    constructor(name: string) { super(name, onJoin); }
  } };
}

const request: RequestInit = {
  method: "POST",
  credentials: "omit",
  cache: "no-store",
  mode: "same-origin",
  redirect: "error",
  headers: { "Content-Type": "application/json" },
};

/**
 * Only the latest valid pose is retained between polls. Server responses are
 * complete snapshots, so an omitted peer can be removed without a second channel.
 */
class LocalRoom implements BroadcastChannelLike {
  onmessage: BroadcastChannelLike["onmessage"] = null;
  private latest?: PosePacket;
  private sentSeq = 0;
  private disposed = false;
  private controller?: AbortController;
  private timer?: number;
  private peers = new Map<string, number>();
  private lastSuccess = 0;
  private backoff = 0;
  private status?: ConnectionStatus;
  private notice?: HTMLElement;

  constructor(_name: string, private firstRoster?: (peers: readonly PosePacket[]) => void) {}

  postMessage(data: unknown): void {
    if (this.disposed) return;
    if (isValidHelloOrLeavePacket(data)) {
      if (data.type === "leave" && data.presenceId === this.latest?.presenceId) this.close();
      // Newcomers receive the full room on their first pose.
      return;
    }
    if (!isValidPosePacket(data)) return;
    if (this.latest && (this.latest.presenceId !== data.presenceId || this.latest.seq >= data.seq)) return;
    this.latest = data;
    if (!this.controller && this.timer === undefined) this.schedule(0);
  }

  private schedule(delay: number) {
    this.timer = window.setTimeout(() => {
      this.timer = undefined;
      void this.poll();
    }, delay);
  }

  private async poll() {
    const packet = this.latest;
    if (this.disposed || this.controller || !packet || packet.seq <= this.sentSeq) return;
    const controller = this.controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2600);
    try {
      // Reject damaged or extended objects again after serialization.
      const body = JSON.stringify(packet);
      if (body.length > 1024 || !isValidPosePacket(JSON.parse(body))) return;
      const response = await fetch(ENDPOINT, { ...request, body, signal: controller.signal });
      if (!response.ok) {
        if (!this.disposed && response.status === 429) this.report("full");
        throw new Error("Room unavailable");
      }
      const size = Number(response.headers.get("Content-Length"));
      if (!size || size > ROOM_SIZE * 1024) throw new Error("Invalid room size");
      const data: unknown = await response.json();
      if (this.disposed) return;
      if (!Array.isArray(data) || data.length >= ROOM_SIZE ||
          !data.every(row => isValidPosePacket(row) && row.presenceId !== packet.presenceId)) {
        throw new Error("Invalid pose list");
      }
      this.lastSuccess = performance.now();
      this.sentSeq = packet.seq;
      this.backoff = 0;
      this.report("online");
      const greet = this.firstRoster;
      this.firstRoster = undefined;
      greet?.(data);
      this.receive(data);
    } catch {
      if (this.disposed) return;
      this.backoff = Math.min((this.backoff || 160) * 2, 3000);
      if (this.backoff >= 640 && this.status !== "full") this.report("offline");
      if (performance.now() - this.lastSuccess >= 6000 || this.status === "full") this.receive([]);
    } finally {
      window.clearTimeout(timeout);
      this.controller = undefined;
      if (!this.disposed) this.schedule(this.backoff || 100);
    }
  }

  private receive(snapshot: PosePacket[]) {
    const next = new Map<string, number>();
    for (const row of snapshot) {
      next.set(row.presenceId, row.seq);
      if ((this.peers.get(row.presenceId) ?? -1) < row.seq) {
        this.onmessage?.(new MessageEvent("message", { data: row }));
      }
    }
    for (const [presenceId, seq] of this.peers) {
      if (!next.has(presenceId)) {
        this.onmessage?.(new MessageEvent("message", { data: { type: "leave", presenceId, seq } }));
      }
    }
    this.peers = next;
  }

  private report(status: ConnectionStatus) {
    if (this.status === status) return;
    this.status = status;
    this.notice?.remove();
    if (status === "offline" || status === "full") {
      const note = document.createElement("div");
      note.role = "status";
      note.style.cssText = "position:fixed;inset:25% auto auto 50%;translate:-50% 0;width:max-content;max-width:90vw;pointer-events:none;z-index:15;border-radius:12px;padding:10px 16px;background:#123434ed;color:#fce7bc;font-size:13px";
      note.textContent = status === "full" ? "同游已满 8 人，空位出现时会自动加入。" : "暂时无法连接同游伙伴，正在重连。";
      this.notice = note;
      document.body.append(note);
    }
    window.dispatchEvent(new CustomEvent("yonghe-room-status", { detail: status }));
  }

  close(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.onmessage = null;
    window.clearTimeout(this.timer);
    this.controller?.abort();
    this.peers.clear();
    this.report("closed");
    if (!this.latest) return;
    const body = JSON.stringify({
      type: "leave", presenceId: this.latest.presenceId,
      seq: Math.min(Number.MAX_SAFE_INTEGER, this.latest.seq + 1),
    });
    this.latest = undefined;
    void fetch(ENDPOINT, { ...request, body, keepalive: true }).catch(() => {
      // The relay removes a disconnected visitor automatically.
    });
  }
}
