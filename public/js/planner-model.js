// Model planner: denah 2D (meter; x ke kanan, y ke bawah) -> daftar kotak 3D.
// Daftar yang sama dipakai tampilan browser (three.js) dan ekspor skrip Blender.

export const ROOM_TYPES = {
  keluarga: { label: "Ruang keluarga", floor: "wood" },
  tidur: { label: "Kamar tidur", floor: "wood" },
  dapur: { label: "Dapur / makan", floor: "stone" },
  mandi: { label: "Kamar mandi", floor: "tile" },
  teras: { label: "Teras / balkon", floor: "deck" },
};

// warna, kekasaran
export const MATERIALS = {
  wall: ["#eeebe4", 0.9], cap: ["#dfe3e8", 0.8], wood: ["#b98a5e", 0.45], stone: ["#d8d0c2", 0.35],
  tile: ["#b9c3c6", 0.25], deck: ["#8d6747", 0.6], darkwood: ["#6b4428", 0.5], oak: ["#c29b72", 0.5],
  fabric: ["#9aa0a6", 0.95], linen: ["#f3f0ea", 0.95], accent: ["#3f5570", 0.9], white: ["#f7f7f5", 0.3],
  black: ["#17181a", 0.3], metal: ["#9a9ea3", 0.25], green: ["#4f7a3a", 0.8], pot: ["#b4643e", 0.7],
  glass: ["#a9cfe0", 0.05],
};

// Bagian furnitur: [dx, dy, z, lebar, dalam, tinggi, material]; sisi "belakang" menghadap atas denah.
export const FURNITURE = {
  kasurDouble: { label: "Kasur double", parts: [[0, 0, 0, 1.7, 2.1, 0.3, "darkwood"], [0, 0.03, 0.3, 1.6, 2, 0.22, "linen"], [0, 0.4, 0.52, 1.62, 1.2, 0.04, "accent"], [-0.4, -0.72, 0.52, 0.6, 0.38, 0.14, "white"], [0.4, -0.72, 0.52, 0.6, 0.38, 0.14, "white"], [0, -1.09, 0, 1.8, 0.1, 1, "darkwood"]] },
  kasurSingle: { label: "Kasur single", parts: [[0, 0, 0, 1, 2.05, 0.3, "darkwood"], [0, 0.03, 0.3, 0.9, 1.95, 0.2, "linen"], [0, 0.4, 0.5, 0.92, 1.1, 0.04, "accent"], [0, -0.7, 0.5, 0.6, 0.35, 0.13, "white"]] },
  sofa: { label: "Sofa", parts: [[0, 0, 0.05, 2.1, 0.9, 0.35, "fabric"], [0, -0.35, 0.4, 2.1, 0.2, 0.45, "fabric"], [-0.96, 0.05, 0.4, 0.18, 0.8, 0.2, "fabric"], [0.96, 0.05, 0.4, 0.18, 0.8, 0.2, "fabric"], [-0.55, -0.18, 0.4, 0.45, 0.14, 0.35, "linen"], [0.55, -0.18, 0.4, 0.45, 0.14, 0.35, "accent"]] },
  mejaTamu: { label: "Meja tamu", parts: [[0, 0, 0.32, 1.1, 0.6, 0.06, "oak"], [0, 0, 0, 0.8, 0.35, 0.32, "darkwood"]] },
  mejaMakan: { label: "Meja makan", parts: [[0, 0, 0.72, 1.6, 0.9, 0.05, "oak"], [0, 0, 0, 1.2, 0.1, 0.72, "darkwood"],
    ...[[-0.45, -0.7], [0.45, -0.7], [-0.45, 0.7], [0.45, 0.7]].flatMap(([x, y]) => [[x, y, 0.42, 0.45, 0.45, 0.06, "linen"], [x, y, 0, 0.08, 0.08, 0.42, "darkwood"], [x, y + Math.sign(y) * 0.2, 0.48, 0.45, 0.06, 0.45, "linen"]])] },
  lemari: { label: "Lemari", parts: [[0, 0, 0, 1.6, 0.6, 2.1, "darkwood"], [0, 0.31, 0.1, 0.02, 0.02, 1.9, "metal"]] },
  tv: { label: "Meja TV", parts: [[0, 0, 0, 1.8, 0.4, 0.45, "oak"], [0, -0.1, 0.55, 1.3, 0.05, 0.75, "black"]] },
  dapurSet: { label: "Kitchen set", parts: [[0, 0, 0, 2.4, 0.6, 0.86, "white"], [0, 0, 0.86, 2.44, 0.64, 0.04, "black"], [-0.6, 0, 0.9, 0.55, 0.45, 0.01, "metal"], [0.65, 0, 0.9, 0.55, 0.45, 0.01, "black"]] },
  kulkas: { label: "Kulkas", parts: [[0, 0, 0, 0.7, 0.7, 1.75, "metal"], [-0.2, 0.36, 0.7, 0.03, 0.03, 0.7, "black"]] },
  kloset: { label: "Kloset", parts: [[0, 0.08, 0, 0.38, 0.5, 0.4, "white"], [0, -0.24, 0, 0.42, 0.18, 0.75, "white"]] },
  wastafel: { label: "Wastafel", parts: [[0, 0, 0, 0.8, 0.45, 0.8, "oak"], [0, 0, 0.8, 0.5, 0.35, 0.12, "white"], [0, -0.21, 1.05, 0.6, 0.03, 0.7, "glass"]] },
  shower: { label: "Shower", parts: [[0, 0, 0, 0.9, 0.9, 0.05, "white"], [0.44, 0, 0.05, 0.02, 0.9, 1.9, "glass"], [-0.35, -0.4, 0.05, 0.04, 0.04, 2, "metal"]] },
  tanaman: { label: "Tanaman", parts: [[0, 0, 0, 0.32, 0.32, 0.35, "pot"], [0, 0, 0.35, 0.5, 0.3, 0.35, "green"], [0, 0, 0.55, 0.3, 0.5, 0.35, "green"], [0, 0, 0.85, 0.25, 0.25, 0.25, "green"]] },
};

export const WALL_T = 0.12;
const round = (n) => Math.round(n * 1000) / 1000;

// Dinding = tepi ruangan; tepi berimpit digabung jadi satu.
export function wallSegments(rooms) {
  const lines = new Map();
  const add = (dir, pos, a, b) => {
    const k = dir + round(pos);
    if (!lines.has(k)) lines.set(k, { dir, pos: round(pos), spans: [] });
    lines.get(k).spans.push([round(a), round(b)]);
  };
  for (const r of rooms) {
    if (r.type === "teras") continue; // teras pakai railing, lihat buildScene
    add("h", r.y, r.x, r.x + r.w); add("h", r.y + r.d, r.x, r.x + r.w);
    add("v", r.x, r.y, r.y + r.d); add("v", r.x + r.w, r.y, r.y + r.d);
  }
  const out = [];
  for (const { dir, pos, spans } of lines.values()) {
    spans.sort((p, q) => p[0] - q[0]);
    let [a, b] = spans[0];
    for (const [c, d] of spans.slice(1)) {
      if (c <= b + 0.001) b = Math.max(b, d);
      else { out.push({ dir, pos, a, b }); [a, b] = [c, d]; }
    }
    out.push({ dir, pos, a, b });
  }
  return out;
}

// Titik bukaan ditempel ke dinding terdekat (maks. 0,5 m), dijaga tidak melewati ujung.
export function snapToWall(rooms, x, y, width) {
  let best = null;
  for (const s of wallSegments(rooms)) {
    const along = s.dir === "h" ? x : y;
    const dist = Math.abs((s.dir === "h" ? y : x) - s.pos);
    if (along < s.a || along > s.b || s.b - s.a < width || dist > 0.5) continue;
    if (!best || dist < best.dist) {
      const c = Math.min(Math.max(along, s.a + width / 2), s.b - width / 2);
      best = { dist, dir: s.dir, x: round(s.dir === "h" ? c : s.pos), y: round(s.dir === "h" ? s.pos : c) };
    }
  }
  return best;
}

export function furnitureSize(item) {
  let w = 0, d = 0;
  for (const [dx, dy, , pw, pd] of FURNITURE[item.type].parts) {
    w = Math.max(w, 2 * Math.abs(dx) + pw); d = Math.max(d, 2 * Math.abs(dy) + pd);
  }
  return item.rot % 180 ? [d, w] : [w, d];
}

// Kotak: { x, y, z (bawah), w, d, h, m }
export function buildScene(plan, cut) {
  const boxes = [];
  const box = (x, y, z, w, d, h, m) => { if (w > 0.001 && d > 0.001 && h > 0.001) boxes.push({ x: round(x), y: round(y), z: round(z), w: round(w), d: round(d), h: round(h), m }); };

  for (const r of plan.rooms) {
    box(r.x + r.w / 2, r.y + r.d / 2, -0.15, r.w, r.d, 0.15, ROOM_TYPES[r.type].floor);
    if (r.type === "teras") {
      for (const [x, y, w, d] of [[r.x + r.w / 2, r.y, r.w, 0.05], [r.x + r.w / 2, r.y + r.d, r.w, 0.05], [r.x, r.y + r.d / 2, 0.05, r.d], [r.x + r.w, r.y + r.d / 2, 0.05, r.d]]) {
        box(x, y, 0.9, w, d, 0.05, "black");
        const n = Math.ceil(Math.max(w, d) / 0.25);
        for (let i = 0; i <= n; i++) box(w > d ? x - w / 2 + (w * i) / n : x, w > d ? y : y - d / 2 + (d * i) / n, 0, 0.03, 0.03, 0.9, "black");
      }
    }
  }

  const H = Math.min(cut, plan.height);
  for (const s of wallSegments(plan.rooms)) {
    // dinding horizontal diperpanjang, vertikal diperpendek, supaya sudut tidak saling tumpuk
    const ext = s.dir === "h" ? WALL_T / 2 : -WALL_T / 2;
    const start = s.a - ext, end = s.b + ext;
    const piece = (a, b, z0, z1, m = "wall", t = WALL_T) => {
      // dinding vertikal 2 mm lebih rendah agar persilangan tidak berimpit (bintik hitam di Cycles)
      const c = (a + b) / 2, len = b - a, cutTop = s.dir === "h" ? H : H - 0.002, top = Math.min(z1, cutTop);
      if (top - z0 <= 0.001 || len <= 0.001) return;
      const at = (z, h, mat) => s.dir === "h" ? box(c, s.pos, z, len, t, h, mat) : box(s.pos, c, z, t + 0.002, len, h, mat);
      at(z0, top - z0, m);
      if (m === "wall" && top === cutTop) at(cutTop, 0.02, "cap"); // bidang potong
    };
    const holes = plan.openings
      .filter((o) => o.dir === s.dir && Math.abs((s.dir === "h" ? o.y : o.x) - s.pos) < 0.01)
      .map((o) => { const c = s.dir === "h" ? o.x : o.y; return { a: c - o.w / 2, b: c + o.w / 2, type: o.type }; })
      .filter((o) => o.a >= s.a - 0.01 && o.b <= s.b + 0.01)
      .sort((p, q) => p.a - q.a);
    let cur = start;
    for (const o of holes) {
      const a = Math.max(o.a, cur);
      piece(cur, a, 0, plan.height);
      piece(a, o.b, 2.1, plan.height);
      if (o.type === "window") { piece(a, o.b, 0, 0.9); piece(a, o.b, 0.9, 2.1, "glass", 0.04); }
      cur = Math.max(cur, o.b);
    }
    piece(cur, end, 0, plan.height);
  }

  for (const f of plan.furniture) {
    const turns = (((f.rot / 90) % 4) + 4) % 4;
    for (let [dx, dy, z, w, d, h, m] of FURNITURE[f.type].parts) {
      for (let i = 0; i < turns; i++) { [dx, dy] = [-dy, dx]; [w, d] = [d, w]; }
      box(f.x + dx, f.y + dy, z, w, d, h, m);
    }
  }
  return boxes;
}

export function bounds(rooms) {
  if (!rooms.length) return { x0: 0, y0: 0, x1: 10, y1: 8 };
  return {
    x0: Math.min(...rooms.map((r) => r.x)), y0: Math.min(...rooms.map((r) => r.y)),
    x1: Math.max(...rooms.map((r) => r.x + r.w)), y1: Math.max(...rooms.map((r) => r.y + r.d)),
  };
}
