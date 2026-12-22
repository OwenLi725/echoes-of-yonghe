#!/usr/bin/env python3
"""
Prepare pruned & merged KayKit CC0 chibi GLB models for Yonghe Cloud Sanctuary (v3).

Inputs (KayKit Character Pack: Adventurers 1.0, CC0 1.0 Universal):
  - Mage.glb   -> source/src/assets/models/chibi_scholar.glb
                  (Scholar_Body + Scholar_Head + hair-free Monk_Head + 9 curated clips)
  - Rogue.glb  -> source/src/assets/models/chibi_maiden.glb
                  (Maiden_Body + Maiden_Head, 0 animation clips - shares 41-joint rig)
  - Knight.glb -> source/src/assets/models/chibi_noble.glb
                  (Noble_Body + Noble_Head, 0 animation clips - shares 41-joint rig)

Usage:
  python3 scripts/prepare_chibi_glbs.py --input-dir /tmp/r3_kaykit
"""

from __future__ import annotations

import argparse
import json
import math
import struct
from collections import Counter, defaultdict, deque
from pathlib import Path
from typing import Any

GLB_MAGIC = 0x46546C67
GLB_VERSION = 2
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942

COMP_FMT = {
    5120: "b",
    5121: "B",
    5122: "h",
    5123: "H",
    5125: "I",
    5126: "f",
}

TYPE_COUNT = {
    "SCALAR": 1,
    "VEC2": 2,
    "VEC3": 3,
    "VEC4": 4,
    "MAT2": 4,
    "MAT3": 9,
    "MAT4": 16,
}

CURATED_ANIMATIONS = (
    "Idle",
    "Walking_A",
    "Walking_B",
    "Running_A",
    "Sit_Floor_Idle",
    "Sit_Floor_Down",
    "Cheer",
    "Interact",
    "PickUp",
)

SUBMESH_SUFFIXES = ("_Body", "_ArmLeft", "_ArmRight", "_LegLeft", "_LegRight")


def read_glb(path: Path) -> tuple[dict[str, Any], bytes]:
    data = path.read_bytes()
    magic, version, total_len = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC or version != GLB_VERSION or total_len != len(data):
        raise ValueError(f"Invalid GLB header in {path}")
    offset = 12
    gltf: dict[str, Any] | None = None
    bin_bytes = b""
    while offset < len(data):
        chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
        offset += 8
        chunk = data[offset : offset + chunk_len]
        offset += chunk_len
        if chunk_type == CHUNK_JSON:
            gltf = json.loads(chunk.decode("utf-8"))
        elif chunk_type == CHUNK_BIN:
            bin_bytes = chunk
    if gltf is None:
        raise ValueError(f"Missing JSON chunk in {path}")
    return gltf, bin_bytes


def write_glb(path: Path, gltf: dict[str, Any], bin_bytes: bytes) -> None:
    json_raw = json.dumps(gltf, separators=(",", ":"), ensure_ascii=True).encode("utf-8")
    json_pad = (-len(json_raw)) % 4
    json_chunk = json_raw + (b" " * json_pad)

    bin_pad = (-len(bin_bytes)) % 4
    bin_chunk = bin_bytes + (b"\x00" * bin_pad)

    total_len = 12 + 8 + len(json_chunk) + 8 + len(bin_chunk)
    header = struct.pack("<III", GLB_MAGIC, GLB_VERSION, total_len)
    json_hdr = struct.pack("<II", len(json_chunk), CHUNK_JSON)
    bin_hdr = struct.pack("<II", len(bin_chunk), CHUNK_BIN)

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + json_hdr + json_chunk + bin_hdr + bin_chunk)


def read_accessor(gltf: dict[str, Any], bin_bytes: bytes, acc_idx: int) -> list[Any]:
    acc = gltf["accessors"][acc_idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    base = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    ccount = TYPE_COUNT[acc["type"]]
    cfmt = COMP_FMT[acc["componentType"]]
    elem_fmt = "<" + (cfmt * ccount)
    elem_size = struct.calcsize(elem_fmt)
    stride = bv.get("byteStride", 0) or elem_size
    count = acc["count"]
    out: list[Any] = []
    for i in range(count):
        vals = struct.unpack_from(elem_fmt, bin_bytes, base + i * stride)
        out.append(vals[0] if ccount == 1 else tuple(vals))
    return out


def mat4_identity() -> list[float]:
    return [
        1.0, 0.0, 0.0, 0.0,
        0.0, 1.0, 0.0, 0.0,
        0.0, 0.0, 1.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]


def mat4_from_trs(node: dict[str, Any]) -> list[float]:
    if "matrix" in node:
        return [float(x) for x in node["matrix"]]
    tx, ty, tz = node.get("translation", [0.0, 0.0, 0.0])
    qx, qy, qz, qw = node.get("rotation", [0.0, 0.0, 0.0, 1.0])
    sx, sy, sz = node.get("scale", [1.0, 1.0, 1.0])

    x2, y2, z2 = qx + qx, qy + qy, qz + qz
    xx, xy, xz = qx * x2, qx * y2, qx * z2
    yy, yz, zz = qy * y2, qy * z2, qz * z2
    wx, wy, wz = qw * x2, qw * y2, qw * z2

    # Column-major glTF matrix
    return [
        (1.0 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0.0,
        (xy - wz) * sy, (1.0 - (xx + zz)) * sy, (yz + wx) * sy, 0.0,
        (xz + wy) * sz, (yz - wx) * sz, (1.0 - (xx + yy)) * sz, 0.0,
        float(tx), float(ty), float(tz), 1.0,
    ]


def is_identity_mat4(m: list[float], eps: float = 1e-6) -> bool:
    ident = mat4_identity()
    return all(abs(a - b) <= eps for a, b in zip(m, ident))


def transform_point(m: list[float], p: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = p
    return (
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
    )


def normal_matrix_3x3(m: list[float]) -> tuple[float, ...]:
    # Upper 3x3 column-major -> inverse transpose
    a00, a10, a20 = m[0], m[1], m[2]
    a01, a11, a21 = m[4], m[5], m[6]
    a02, a12, a22 = m[8], m[9], m[10]

    c00 = a11 * a22 - a12 * a21
    c01 = -(a10 * a22 - a12 * a20)
    c02 = a10 * a21 - a11 * a20
    c10 = -(a01 * a22 - a02 * a21)
    c11 = a00 * a22 - a02 * a20
    c12 = -(a00 * a21 - a01 * a20)
    c20 = a01 * a12 - a02 * a11
    c21 = -(a00 * a12 - a02 * a10)
    c22 = a00 * a11 - a01 * a10

    det = a00 * c00 + a01 * c01 + a02 * c02
    if abs(det) < 1e-12:
        return (1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0)
    inv_det = 1.0 / det
    # Transpose of cofactor matrix is adjugate; inverse transpose is cofactor / det
    return (
        c00 * inv_det, c01 * inv_det, c02 * inv_det,
        c10 * inv_det, c11 * inv_det, c12 * inv_det,
        c20 * inv_det, c21 * inv_det, c22 * inv_det,
    )


def transform_normal(nm: tuple[float, ...], n: tuple[float, float, float]) -> tuple[float, float, float]:
    x = nm[0] * n[0] + nm[3] * n[1] + nm[6] * n[2]
    y = nm[1] * n[0] + nm[4] * n[1] + nm[7] * n[2]
    z = nm[2] * n[0] + nm[5] * n[1] + nm[8] * n[2]
    ln = math.sqrt(x * x + y * y + z * z)
    if ln < 1e-12:
        return (0.0, 1.0, 0.0)
    return (x / ln, y / ln, z / ln)


def extract_mesh_data(gltf: dict[str, Any], bin_bytes: bytes, node_idx: int) -> dict[str, Any]:
    node = gltf["nodes"][node_idx]
    mesh = gltf["meshes"][node["mesh"]]
    prim = mesh["primitives"][0]
    attrs = prim["attributes"]

    pos = [tuple(float(c) for c in v) for v in read_accessor(gltf, bin_bytes, attrs["POSITION"])]
    norm = [tuple(float(c) for c in v) for v in read_accessor(gltf, bin_bytes, attrs["NORMAL"])]
    uv = [tuple(float(c) for c in v) for v in read_accessor(gltf, bin_bytes, attrs["TEXCOORD_0"])]
    jnt = [tuple(int(c) for c in v) for v in read_accessor(gltf, bin_bytes, attrs["JOINTS_0"])]
    wgt = [tuple(float(c) for c in v) for v in read_accessor(gltf, bin_bytes, attrs["WEIGHTS_0"])]
    idx = [int(i) for i in read_accessor(gltf, bin_bytes, prim["indices"])]

    m = mat4_from_trs(node)
    if not is_identity_mat4(m):
        nm = normal_matrix_3x3(m)
        pos = [transform_point(m, p) for p in pos]
        norm = [transform_normal(nm, n) for n in norm]

    return {
        "pos": pos,
        "norm": norm,
        "uv": uv,
        "jnt": jnt,
        "wgt": wgt,
        "idx": idx,
    }


def merge_mesh_parts(parts: list[dict[str, Any]]) -> dict[str, Any]:
    pos: list[tuple[float, float, float]] = []
    norm: list[tuple[float, float, float]] = []
    uv: list[tuple[float, float]] = []
    jnt: list[tuple[int, int, int, int]] = []
    wgt: list[tuple[float, float, float, float]] = []
    idx: list[int] = []

    for part in parts:
        base = len(pos)
        pos.extend(part["pos"])
        norm.extend(part["norm"])
        uv.extend(part["uv"])
        jnt.extend(part["jnt"])
        wgt.extend(part["wgt"])
        idx.extend(i + base for i in part["idx"])

    return {"pos": pos, "norm": norm, "uv": uv, "jnt": jnt, "wgt": wgt, "idx": idx}


def vec_sub(a: tuple[float, float, float], b: tuple[float, float, float]) -> tuple[float, float, float]:
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def vec_add(a: tuple[float, float, float], b: tuple[float, float, float]) -> tuple[float, float, float]:
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def vec_scale(a: tuple[float, float, float], s: float) -> tuple[float, float, float]:
    return (a[0] * s, a[1] * s, a[2] * s)


def vec_dot(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def vec_cross(a: tuple[float, float, float], b: tuple[float, float, float]) -> tuple[float, float, float]:
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def vec_norm(a: tuple[float, float, float]) -> tuple[float, float, float]:
    l = math.sqrt(vec_dot(a, a))
    if l < 1e-12:
        return (0.0, 1.0, 0.0)
    return (a[0] / l, a[1] / l, a[2] / l)


def slerp_dir(d0: tuple[float, float, float], d1: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    dot = max(-1.0, min(1.0, vec_dot(d0, d1)))
    if dot > 0.9995:
        return vec_norm(vec_add(vec_scale(d0, 1.0 - t), vec_scale(d1, t)))
    theta = math.acos(dot)
    sin_theta = math.sin(theta)
    s0 = math.sin((1.0 - t) * theta) / sin_theta
    s1 = math.sin(t * theta) / sin_theta
    return vec_norm(vec_add(vec_scale(d0, s0), vec_scale(d1, s1)))


def compact_mesh(
    pos: list[tuple[float, float, float]],
    norm: list[tuple[float, float, float]],
    uv: list[tuple[float, float]],
    jnt: list[tuple[int, int, int, int]],
    wgt: list[tuple[float, float, float, float]],
    tris: list[tuple[int, int, int]],
) -> dict[str, Any]:
    used_vis = sorted({vi for tri in tris for vi in tri})
    remap = {old: new for new, old in enumerate(used_vis)}
    return {
        "pos": [pos[i] for i in used_vis],
        "norm": [norm[i] for i in used_vis],
        "uv": [uv[i] for i in used_vis],
        "jnt": [jnt[i] for i in used_vis],
        "wgt": [wgt[i] for i in used_vis],
        "idx": [remap[vi] for tri in tris for vi in tri],
    }


def clean_body_part(body_data: dict[str, Any], src_prefix: str) -> dict[str, Any]:
    """
    Strip Western RPG belt buckles, potion flasks, side pouches, leather chest straps,
    and shield badges from the torso sub-mesh while keeping the underlying tunic/robe/sash intact.
    """
    pos = body_data["pos"]
    norm = body_data["norm"]
    uv = body_data["uv"]
    jnt = body_data["jnt"]
    wgt = body_data["wgt"]
    idx = body_data["idx"]
    tris = [tuple(idx[i : i + 3]) for i in range(0, len(idx), 3)]

    def uv_cell(vi: int) -> tuple[int, int]:
        return (min(7, max(0, int(uv[vi][0] * 8.0))), min(3, max(0, int(uv[vi][1] * 4.0))))

    v2t: dict[int, list[int]] = defaultdict(list)
    for ti, tri in enumerate(tris):
        for vi in tri:
            v2t[vi].append(ti)

    visited = [False] * len(tris)
    kept_tris: list[tuple[int, int, int]] = []

    for ti in range(len(tris)):
        if visited[ti]:
            continue
        q = deque([ti])
        visited[ti] = True
        comp: list[int] = []
        while q:
            cur = q.popleft()
            comp.append(cur)
            for vi in tris[cur]:
                for nti in v2t[vi]:
                    if not visited[nti]:
                        visited[nti] = True
                        q.append(nti)

        vs = {vi for cti in comp for vi in tris[cti]}
        cells = {uv_cell(vi) for vi in vs}
        xs = [pos[vi][0] for vi in vs]
        ys = [pos[vi][1] for vi in vs]
        zs = [pos[vi][2] for vi in vs]
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        minz, maxz = min(zs), max(zs)

        drop = False
        if src_prefix == "Mage":
            if minx > 0.14 and miny >= 0.54 and maxy <= 0.83 and minz > 0.19:
                drop = True  # Potion flask & bottle strap
            elif maxx < -0.16 and miny >= 0.54 and maxy <= 0.76 and minz > 0.22:
                drop = True  # Side hip pouch & clasp
            elif minx >= -0.12 and maxx <= 0.12 and miny >= 0.59 and maxy <= 0.76 and minz >= 0.24:
                drop = True  # Square RPG belt buckle
        elif src_prefix == "Rogue":
            if maxx < -0.16 and miny >= 0.44 and maxy <= 0.66 and minz > 0.21:
                drop = True  # Left hip pouch & clasp
            elif minx > 0.33 and miny >= 0.44 and maxy <= 0.66 and maxz < -0.03:
                drop = True  # Right hip pouch & clasp
            elif minx >= -0.12 and maxx <= 0.12 and miny >= 0.49 and maxy <= 0.66 and minz >= 0.22:
                drop = True  # Square RPG belt buckle
            elif minx >= -0.09 and maxx <= 0.09 and miny >= 0.79 and maxy <= 0.86 and minz >= 0.29:
                drop = True  # Chest leather strap clasp
        elif src_prefix == "Knight":
            if cells == {(2, 1)}:
                drop = True  # Square RPG belt buckle
            elif maxx < -0.12 and miny >= 0.77 and maxy <= 1.11 and minz >= 0.16:
                drop = True  # Chest shield crest & ribbons

        if not drop:
            for cti in comp:
                kept_tris.append(tris[cti])

    return compact_mesh(pos, norm, uv, jnt, wgt, kept_tris)


def clean_chibi_head(head_data: dict[str, Any], strip_hair: bool = False) -> dict[str, Any]:
    """
    Build a smooth, lump-free chibi head mesh:
    - Strips protruding 3D dot-eye ovals (cell (2,0)), thick 3D eyebrows (cell (1,0) floating
      components), protruding bulb nose, and Rogue earrings (cell (3,0)).
    - Keeps cute side ears (cell (0,0), |x| > 0.30) and main head sphere (+ hair unless strip_hair=True).
    - If strip_hair=True (Monk_Head), strips hair-cap & back-tie triangles and caps the
      24-edge boundary loop with a smooth 6-ring spherical cranium hemisphere (skin UV (0,0)).
    - Smooths the front-face mouth/lip/frown crease (1.32 <= y <= 1.48, z > 0.25, |x| < 0.28)
      symmetrically onto a smooth chibi face contour and recomputes smooth welded normals.
    """
    pos = list(head_data["pos"])
    norm = list(head_data["norm"])
    uv = list(head_data["uv"])
    jnt = list(head_data["jnt"])
    wgt = list(head_data["wgt"])
    idx = list(head_data["idx"])

    tris = [tuple(idx[i : i + 3]) for i in range(0, len(idx), 3)]

    def uv_cell(vi: int) -> tuple[int, int]:
        return (min(7, max(0, int(uv[vi][0] * 8.0))), min(3, max(0, int(uv[vi][1] * 4.0))))

    qpos = [tuple(round(c, 4) for c in p) for p in pos]
    pos_to_tris: dict[tuple[float, float, float], list[int]] = defaultdict(list)
    for ti, tri in enumerate(tris):
        for vi in tri:
            pos_to_tris[qpos[vi]].append(ti)

    visited = [False] * len(tris)
    comps: list[list[int]] = []
    for ti in range(len(tris)):
        if visited[ti]:
            continue
        q = deque([ti])
        visited[ti] = True
        comp: list[int] = []
        while q:
            cur = q.popleft()
            comp.append(cur)
            for vi in tris[cur]:
                for nti in pos_to_tris[qpos[vi]]:
                    if not visited[nti]:
                        visited[nti] = True
                        q.append(nti)
        comps.append(comp)

    main_comp_idx = max(range(len(comps)), key=lambda ci: len(comps[ci]))
    kept_tris: list[tuple[int, int, int]] = []
    main_skin_tris: list[tuple[int, int, int]] = []
    main_kept_tris: list[tuple[int, int, int]] = []

    for ci, comp in enumerate(comps):
        if ci == main_comp_idx:
            for ti in comp:
                tri = tris[ti]
                is_pure_skin = all(uv_cell(vi) == (0, 0) for vi in tri)
                if is_pure_skin:
                    main_skin_tris.append(tri)
                    main_kept_tris.append(tri)
                    kept_tris.append(tri)
                elif not strip_hair:
                    main_kept_tris.append(tri)
                    kept_tris.append(tri)
        else:
            # Keep only the two side ears (skin cell (0,0), |x| > 0.30); strip eyes/brows/nose/earrings
            comp_verts = [vi for ti in comp for vi in tris[ti]]
            cells = {uv_cell(vi) for vi in comp_verts}
            abs_xs = [abs(pos[vi][0]) for vi in comp_verts]
            is_ear = cells == {(0, 0)} and min(abs_xs) > 0.30 and max(abs_xs) > 0.35
            if is_ear:
                for ti in comp:
                    kept_tris.append(tris[ti])

    center = (0.0, 1.56, 0.01)

    # Smooth out the recessed mouth / frown / lower-lip ridge symmetrically onto chibi cheek-to-chin arc
    r_cheek = 0.439
    r_chin = 0.470
    mouth_q_set: set[tuple[float, float, float]] = set()
    unique_skin_vis = {vi for tri in main_skin_tris for vi in tri}
    for vi in unique_skin_vis:
        px, py, pz = pos[vi]
        if 1.32 <= py <= 1.48 and pz > 0.25 and abs(px) < 0.28:
            mouth_q_set.add(qpos[vi])
            alpha = max(0.0, min(1.0, (1.496 - py) / (1.496 - 1.290)))
            r_target = r_cheek * (1.0 - alpha) + r_chin * alpha
            d = vec_sub(pos[vi], center)
            d_len = math.sqrt(vec_dot(d, d))
            if d_len > 1e-6 and d_len < r_target:
                pos[vi] = vec_add(center, vec_scale(d, r_target / d_len))

    # Recompute qpos after mouth smoothing
    qpos_smooth = [tuple(round(c, 4) for c in p) for p in pos]

    cap_tris: list[tuple[int, int, int]] = []
    if strip_hair:
        dir_edges: Counter[tuple[tuple[float, float, float], tuple[float, float, float]]] = Counter()
        q_to_rep_vi: dict[tuple[float, float, float], int] = {}
        for tri in main_skin_tris:
            a, b, c = tri
            for vi in tri:
                q_to_rep_vi.setdefault(qpos_smooth[vi], vi)
            dir_edges[(qpos_smooth[a], qpos_smooth[b])] += 1
            dir_edges[(qpos_smooth[b], qpos_smooth[c])] += 1
            dir_edges[(qpos_smooth[c], qpos_smooth[a])] += 1

        boundary_edges = [(u, v) for (u, v), _ in dir_edges.items() if dir_edges[(v, u)] == 0]
        next_map = {u: v for u, v in boundary_edges}
        if not boundary_edges:
            raise RuntimeError("Failed to find skin boundary loop on Mage_Head")

        loop_q: list[tuple[float, float, float]] = []
        cur = boundary_edges[0][0]
        seen_q: set[tuple[float, float, float]] = set()
        while cur not in seen_q:
            seen_q.add(cur)
            loop_q.append(cur)
            cur = next_map[cur]

        n_loop = len(loop_q)
        if n_loop != 24:
            raise RuntimeError(f"Expected 24-edge cranium boundary loop, got {n_loop}")

        r_top = 0.44
        n_rings = 6
        head_joint = jnt[q_to_rep_vi[loop_q[0]]]
        head_weight = wgt[q_to_rep_vi[loop_q[0]]]
        skin_uv = (0.04, 0.16)

        ring_vis: list[list[int]] = [[q_to_rep_vi[q] for q in loop_q]]
        b_dirs = [vec_norm(vec_sub(pos[vi], center)) for vi in ring_vis[0]]
        b_rads = [math.sqrt(vec_dot(vec_sub(pos[vi], center), vec_sub(pos[vi], center))) for vi in ring_vis[0]]

        for rk in range(1, n_rings):
            alpha = rk / float(n_rings)
            ang_t = math.sin(alpha * math.pi * 0.5) * 0.85 + alpha * 0.15
            ring: list[int] = []
            for i in range(n_loop):
                d = slerp_dir(b_dirs[i], (0.0, 1.0, 0.0), ang_t)
                rad = b_rads[i] * (1.0 - alpha) + r_top * alpha
                pt = vec_add(center, vec_scale(d, rad))
                vi = len(pos)
                pos.append(pt)
                norm.append(d)
                uv.append(skin_uv)
                jnt.append(head_joint)
                wgt.append(head_weight)
                ring.append(vi)
            ring_vis.append(ring)

        apex_vi = len(pos)
        pos.append(vec_add(center, (0.0, r_top, 0.0)))
        norm.append((0.0, 1.0, 0.0))
        uv.append(skin_uv)
        jnt.append(head_joint)
        wgt.append(head_weight)

        def add_oriented_tri(a: int, b: int, c: int) -> None:
            pa, pb, pc = pos[a], pos[b], pos[c]
            n = vec_cross(vec_sub(pb, pa), vec_sub(pc, pa))
            centroid = vec_scale(vec_add(pa, vec_add(pb, pc)), 1.0 / 3.0)
            out_dir = vec_sub(centroid, center)
            if vec_dot(n, out_dir) < 0.0:
                cap_tris.append((a, c, b))
            else:
                cap_tris.append((a, b, c))

        for rk in range(n_rings - 1):
            r0 = ring_vis[rk]
            r1 = ring_vis[rk + 1]
            for i in range(n_loop):
                i2 = (i + 1) % n_loop
                add_oriented_tri(r0[i2], r0[i], r1[i])
                add_oriented_tri(r0[i2], r1[i], r1[i2])

        top_ring = ring_vis[-1]
        for i in range(n_loop):
            i2 = (i + 1) % n_loop
            add_oriented_tri(top_ring[i2], top_ring[i], apex_vi)

    all_tris = kept_tris + cap_tris
    qpos_final = [tuple(round(c, 4) for c in p) for p in pos]

    # Recompute smooth welded normals for mouth-smoothed region (+1 ring) and cranium cap+boundary
    mouth_zone_q: set[tuple[float, float, float]] = set()
    for tri in main_skin_tris:
        if any(qpos[vi] in mouth_q_set for vi in tri):
            for vi in tri:
                mouth_zone_q.add(qpos_final[vi])

    cap_zone_q = {qpos_final[vi] for tri in cap_tris for vi in tri}
    recompute_q = mouth_zone_q | cap_zone_q

    q_accum: dict[tuple[float, float, float], tuple[float, float, float]] = defaultdict(lambda: (0.0, 0.0, 0.0))
    for tri in main_skin_tris + cap_tris:
        pa, pb, pc = pos[tri[0]], pos[tri[1]], pos[tri[2]]
        fn = vec_cross(vec_sub(pb, pa), vec_sub(pc, pa))
        for vi in tri:
            qk = qpos_final[vi]
            if qk in recompute_q:
                q_accum[qk] = vec_add(q_accum[qk], fn)

    for tri in main_skin_tris + cap_tris:
        for vi in tri:
            qk = qpos_final[vi]
            if qk in recompute_q:
                norm[vi] = vec_norm(q_accum[qk])

    return compact_mesh(pos, norm, uv, jnt, wgt, all_tris)


class BinBuilder:
    def __init__(self) -> None:
        self.buf = bytearray()
        self.buffer_views: list[dict[str, Any]] = []
        self.accessors: list[dict[str, Any]] = []
        self._dedup_cache: dict[tuple[Any, ...], int] = {}

    def _align4(self) -> None:
        pad = (-len(self.buf)) % 4
        if pad:
            self.buf.extend(b"\x00" * pad)

    def add_bytes_view(self, raw: bytes, target: int | None = None) -> int:
        self._align4()
        offset = len(self.buf)
        self.buf.extend(raw)
        bv: dict[str, Any] = {
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(raw),
        }
        if target is not None:
            bv["target"] = target
        idx = len(self.buffer_views)
        self.buffer_views.append(bv)
        return idx

    def add_accessor(
        self,
        raw: bytes,
        component_type: int,
        acc_type: str,
        count: int,
        target: int | None = None,
        min_vals: list[float] | None = None,
        max_vals: list[float] | None = None,
        normalized: bool = False,
        dedup: bool = False,
    ) -> int:
        cache_key = (
            raw,
            component_type,
            acc_type,
            count,
            target,
            tuple(min_vals) if min_vals is not None else None,
            tuple(max_vals) if max_vals is not None else None,
            normalized,
        )
        if dedup and cache_key in self._dedup_cache:
            return self._dedup_cache[cache_key]

        bv_idx = self.add_bytes_view(raw, target=target)
        acc: dict[str, Any] = {
            "bufferView": bv_idx,
            "componentType": component_type,
            "count": count,
            "type": acc_type,
        }
        if min_vals is not None:
            acc["min"] = min_vals
        if max_vals is not None:
            acc["max"] = max_vals
        if normalized:
            acc["normalized"] = True
        idx = len(self.accessors)
        self.accessors.append(acc)
        if dedup:
            self._dedup_cache[cache_key] = idx
        return idx


def pack_mesh_to_gltf(
    bb: BinBuilder,
    mesh_name: str,
    mesh_data: dict[str, Any],
    material_idx: int,
) -> dict[str, Any]:
    pos = mesh_data["pos"]
    norm = mesh_data["norm"]
    uv = mesh_data["uv"]
    jnt = mesh_data["jnt"]
    wgt = mesh_data["wgt"]
    idx = mesh_data["idx"]

    vcount = len(pos)
    pos_bytes = b"".join(struct.pack("<3f", *v) for v in pos)
    norm_bytes = b"".join(struct.pack("<3f", *v) for v in norm)
    uv_bytes = b"".join(struct.pack("<2f", *v) for v in uv)
    jnt_bytes = b"".join(struct.pack("<4H", *v) for v in jnt)
    wgt_bytes = b"".join(struct.pack("<4f", *v) for v in wgt)

    min_p = [min(v[i] for v in pos) for i in range(3)]
    max_p = [max(v[i] for v in pos) for i in range(3)]

    if vcount <= 65535:
        idx_comp = 5123  # UNSIGNED_SHORT
        idx_bytes = b"".join(struct.pack("<H", i) for i in idx)
    else:
        idx_comp = 5125  # UNSIGNED_INT
        idx_bytes = b"".join(struct.pack("<I", i) for i in idx)

    pos_acc = bb.add_accessor(pos_bytes, 5126, "VEC3", vcount, target=34962, min_vals=min_p, max_vals=max_p)
    norm_acc = bb.add_accessor(norm_bytes, 5126, "VEC3", vcount, target=34962)
    uv_acc = bb.add_accessor(uv_bytes, 5126, "VEC2", vcount, target=34962)
    jnt_acc = bb.add_accessor(jnt_bytes, 5123, "VEC4", vcount, target=34962)
    wgt_acc = bb.add_accessor(wgt_bytes, 5126, "VEC4", vcount, target=34962)
    idx_acc = bb.add_accessor(idx_bytes, idx_comp, "SCALAR", len(idx), target=34963)

    return {
        "name": mesh_name,
        "primitives": [
            {
                "attributes": {
                    "POSITION": pos_acc,
                    "NORMAL": norm_acc,
                    "TEXCOORD_0": uv_acc,
                    "JOINTS_0": jnt_acc,
                    "WEIGHTS_0": wgt_acc,
                },
                "indices": idx_acc,
                "material": material_idx,
            }
        ],
    }


def build_pruned_glb(
    src_path: Path,
    dst_path: Path,
    src_prefix: str,
    dst_prefix: str,
    keep_animations: bool,
    include_monk_head: bool,
) -> dict[str, Any]:
    src_gltf, src_bin = read_glb(src_path)
    src_nodes = src_gltf["nodes"]
    src_skin = src_gltf["skins"][0]
    joint_set = set(src_skin["joints"])

    # Locate the 6 source mesh nodes
    node_by_name = {n.get("name"): i for i, n in enumerate(src_nodes) if n.get("name")}
    body_parts = []
    for suf in SUBMESH_SUFFIXES:
        part = extract_mesh_data(src_gltf, src_bin, node_by_name[f"{src_prefix}{suf}"])
        if suf == "_Body":
            part = clean_body_part(part, src_prefix)
        body_parts.append(part)
    merged_body = merge_mesh_parts(body_parts)
    raw_head_data = extract_mesh_data(src_gltf, src_bin, node_by_name[f"{src_prefix}_Head"])
    head_data = clean_chibi_head(raw_head_data, strip_hair=False)
    monk_head_data = clean_chibi_head(raw_head_data, strip_hair=True) if include_monk_head else None

    # Keep only Rig + root + 41 skin joints (strip all hats/helmets/capes/weapons)
    rig_idx = node_by_name["Rig"]
    root_idx = node_by_name["root"]
    kept_orig_nodes = sorted(joint_set | {root_idx, rig_idx})
    orig_to_new_node = {old: new for new, old in enumerate(kept_orig_nodes)}

    new_nodes: list[dict[str, Any]] = []
    for old_idx in kept_orig_nodes:
        old_node = src_nodes[old_idx]
        nd: dict[str, Any] = {}
        if "name" in old_node:
            nd["name"] = old_node["name"]
        for k in ("translation", "rotation", "scale", "matrix"):
            if k in old_node:
                nd[k] = old_node[k]
        if "children" in old_node:
            kept_children = [orig_to_new_node[c] for c in old_node["children"] if c in orig_to_new_node]
            if kept_children:
                nd["children"] = kept_children
        new_nodes.append(nd)

    bb = BinBuilder()

    # Copy embedded image (texture 0)
    src_img = src_gltf["images"][0]
    src_img_bv = src_gltf["bufferViews"][src_img["bufferView"]]
    img_offset = src_img_bv.get("byteOffset", 0)
    img_bytes = src_bin[img_offset : img_offset + src_img_bv["byteLength"]]
    img_bv_idx = bb.add_bytes_view(img_bytes)

    # Copy inverseBindMatrices verbatim
    ibm_acc_src = src_gltf["accessors"][src_skin["inverseBindMatrices"]]
    ibm_bv_src = src_gltf["bufferViews"][ibm_acc_src["bufferView"]]
    ibm_off = ibm_bv_src.get("byteOffset", 0) + ibm_acc_src.get("byteOffset", 0)
    ibm_count = ibm_acc_src["count"]
    ibm_bytes = src_bin[ibm_off : ibm_off + ibm_count * 64]
    ibm_acc_idx = bb.add_accessor(ibm_bytes, 5126, "MAT4", ibm_count)

    # Pack meshes and append skinned mesh nodes under Rig
    new_meshes: list[dict[str, Any]] = []
    rig_new_idx = orig_to_new_node[rig_idx]
    rig_children = list(new_nodes[rig_new_idx].get("children", []))

    def append_skinned_mesh(name: str, data: dict[str, Any]) -> None:
        m_idx = len(new_meshes)
        new_meshes.append(pack_mesh_to_gltf(bb, name, data, material_idx=0))
        n_idx = len(new_nodes)
        new_nodes.append({"name": name, "mesh": m_idx, "skin": 0})
        rig_children.append(n_idx)

    append_skinned_mesh(f"{dst_prefix}_Body", merged_body)
    append_skinned_mesh(f"{dst_prefix}_Head", head_data)
    if monk_head_data is not None:
        append_skinned_mesh("Monk_Head", monk_head_data)

    new_nodes[rig_new_idx]["children"] = rig_children

    new_skin: dict[str, Any] = {
        "inverseBindMatrices": ibm_acc_idx,
        "joints": [orig_to_new_node[j] for j in src_skin["joints"]],
    }
    if "skeleton" in src_skin and src_skin["skeleton"] in orig_to_new_node:
        new_skin["skeleton"] = orig_to_new_node[src_skin["skeleton"]]

    # Copy curated animations (deduplicating raw accessors & pruning non-deforming IK helper channels)
    deform_joint_set = set(src_skin["joints"][:23])
    new_animations: list[dict[str, Any]] = []
    if keep_animations:
        acc_cache: dict[int, int] = {}

        def copy_raw_accessor(src_acc_idx: int) -> int:
            if src_acc_idx in acc_cache:
                return acc_cache[src_acc_idx]
            sa = src_gltf["accessors"][src_acc_idx]
            sbv = src_gltf["bufferViews"][sa["bufferView"]]
            ccnt = TYPE_COUNT[sa["type"]]
            cfmt = COMP_FMT[sa["componentType"]]
            elem_size = struct.calcsize("<" + cfmt) * ccnt
            stride = sbv.get("byteStride", 0) or elem_size
            base = sbv.get("byteOffset", 0) + sa.get("byteOffset", 0)
            count = sa["count"]
            if stride == elem_size:
                raw = src_bin[base : base + count * elem_size]
            else:
                raw = b"".join(src_bin[base + i * stride : base + i * stride + elem_size] for i in range(count))
            new_idx = bb.add_accessor(
                raw,
                sa["componentType"],
                sa["type"],
                count,
                min_vals=sa.get("min"),
                max_vals=sa.get("max"),
                normalized=sa.get("normalized", False),
                dedup=True,
            )
            acc_cache[src_acc_idx] = new_idx
            return new_idx

        anim_by_name = {a["name"]: a for a in src_gltf.get("animations", []) if a.get("name")}
        for anim_name in CURATED_ANIMATIONS:
            src_anim = anim_by_name[anim_name]
            new_samplers = []
            sampler_map: dict[int, int] = {}
            new_channels = []
            for ch in src_anim["channels"]:
                target_node = ch["target"]["node"]
                if target_node not in deform_joint_set:
                    continue
                s_idx = ch["sampler"]
                if s_idx not in sampler_map:
                    ss = src_anim["samplers"][s_idx]
                    ns = {
                        "input": copy_raw_accessor(ss["input"]),
                        "output": copy_raw_accessor(ss["output"]),
                    }
                    if "interpolation" in ss:
                        ns["interpolation"] = ss["interpolation"]
                    sampler_map[s_idx] = len(new_samplers)
                    new_samplers.append(ns)
                new_channels.append(
                    {
                        "sampler": sampler_map[s_idx],
                        "target": {
                            "node": orig_to_new_node[target_node],
                            "path": ch["target"]["path"],
                        },
                    }
                )
            new_animations.append(
                {
                    "name": anim_name,
                    "channels": new_channels,
                    "samplers": new_samplers,
                }
            )

    out_gltf: dict[str, Any] = {
        "asset": {
            "version": "2.0",
            "generator": "YongheCloudSanctuary prepare_chibi_glbs.py (KayKit CC0 1.0)",
        },
        "scene": 0,
        "scenes": [{"name": "Scene", "nodes": [rig_new_idx]}],
        "nodes": new_nodes,
        "meshes": new_meshes,
        "skins": [new_skin],
        "materials": src_gltf["materials"],
        "textures": [{"sampler": 0, "source": 0}],
        "images": [
            {
                "bufferView": img_bv_idx,
                "mimeType": src_img.get("mimeType", "image/png"),
                "name": src_img.get("name", f"{dst_prefix.lower()}_texture"),
            }
        ],
        "samplers": src_gltf.get("samplers", [{"magFilter": 9729, "minFilter": 9987}]),
        "buffers": [{"byteLength": len(bb.buf)}],
        "bufferViews": bb.buffer_views,
        "accessors": bb.accessors,
    }
    if new_animations:
        out_gltf["animations"] = new_animations

    write_glb(dst_path, out_gltf, bytes(bb.buf))

    return {
        "file": str(dst_path.name),
        "bytes": dst_path.stat().st_size,
        "meshes": [m["name"] for m in new_meshes],
        "verts": {
            m["name"]: out_gltf["accessors"][m["primitives"][0]["attributes"]["POSITION"]]["count"]
            for m in new_meshes
        },
        "tris": {
            m["name"]: out_gltf["accessors"][m["primitives"][0]["indices"]]["count"] // 3
            for m in new_meshes
        },
        "joints": len(new_skin["joints"]),
        "animations": [a["name"] for a in new_animations],
    }


def main() -> int:
    script_dir = Path(__file__).resolve().parent
    default_out = script_dir.parent / "src" / "assets" / "models"

    parser = argparse.ArgumentParser(description="Prune and merge KayKit CC0 GLB models.")
    parser.add_argument("--input-dir", type=Path, default=Path("/tmp/r3_kaykit"))
    parser.add_argument("--output-dir", type=Path, default=default_out)
    args = parser.parse_args()

    jobs = [
        ("Mage.glb", "chibi_scholar.glb", "Mage", "Scholar", True, True),
        ("Rogue.glb", "chibi_maiden.glb", "Rogue", "Maiden", False, False),
        ("Knight.glb", "chibi_noble.glb", "Knight", "Noble", False, False),
    ]

    reports = []
    for src_name, dst_name, src_prefix, dst_prefix, keep_anims, monk_head in jobs:
        src_path = args.input_dir / src_name
        if not src_path.is_file():
            raise FileNotFoundError(f"Missing input GLB: {src_path}")
        dst_path = args.output_dir / dst_name
        rep = build_pruned_glb(src_path, dst_path, src_prefix, dst_prefix, keep_anims, monk_head)
        reports.append(rep)

    print(json.dumps(reports, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
