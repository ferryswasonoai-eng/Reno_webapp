import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { ROOM_TYPES, MATERIALS, FURNITURE, buildScene, snapToWall, furnitureSize, wallSegments, bounds, WALL_T } from "./planner-model.js";
import { blenderScript } from "./planner-blender.js";

const $ = (id) => document.getElementById(id);
const KEY = "renovbsi-planner-v1";
const empty = () => ({ v: 1, height: 2.8, rooms: [], openings: [], furniture: [] });

// Contoh (ilustrasi), bukan proyek pelanggan.
const room = (type, x, y, w, d) => ({ type, x, y, w, d });
const door = (x, y, dir, w = 0.9) => ({ type: "door", x, y, dir, w });
const win = (x, y, dir, w = 1.4) => ({ type: "window", x, y, dir, w });
const item = (type, x, y, rot = 0) => ({ type, x, y, rot });
const SAMPLE = {
  v: 1, height: 2.8,
  rooms: [room("tidur", 0, 0, 3.6, 3.2), room("mandi", 3.6, 0, 2, 3.2), room("dapur", 5.6, 0, 3.8, 3.2),
    room("keluarga", 0, 3.2, 5.6, 3.6), room("tidur", 5.6, 3.2, 3.8, 3.6), room("teras", 0, 6.8, 5.6, 1.4)],
  openings: [door(2.8, 3.2, "h"), door(4.6, 3.2, "h", 0.8), door(5.6, 1.8, "v", 1.4), door(5.6, 4.2, "v"), door(1.2, 6.8, "h", 1.6),
    win(1.8, 0, "h"), win(4.6, 0, "h", 0.6), win(7.8, 0, "h"), win(9.4, 5, "v", 1.8), win(3.8, 6.8, "h", 2.2), win(0, 5, "v")],
  furniture: [item("kasurDouble", 1.4, 1.2), item("lemari", 3.2, 1, 90), item("shower", 5.05, 0.55), item("kloset", 4.1, 0.4), item("wastafel", 3.92, 2, 270),
    item("dapurSet", 7.9, 0.4), item("kulkas", 6.1, 0.45), item("mejaMakan", 7.6, 2.05), item("tv", 2.6, 3.5), item("mejaTamu", 2.6, 4.9),
    item("sofa", 2.6, 6, 180), item("tanaman", 5.2, 3.6), item("kasurDouble", 7.9, 4.8, 90), item("lemari", 6.6, 6.4, 180), item("tanaman", 4.9, 7.5), item("tanaman", 0.5, 7.5)],
};

let plan = load() || empty();
let tool = "select", selected = null, drag = null, history = [], underlay = null;

function load() { try { return valid(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }
function valid(p) {
  const num = (...v) => v.every(Number.isFinite);
  const ok = p && num(p.height) && [p.rooms, p.openings, p.furniture].every(Array.isArray) &&
    p.rooms.every((r) => ROOM_TYPES[r.type] && num(r.x, r.y, r.w, r.d)) &&
    p.openings.every((o) => num(o.x, o.y, o.w)) &&
    p.furniture.every((f) => FURNITURE[f.type] && num(f.x, f.y, f.rot));
  return ok ? p : null;
}
const snapshot = () => { history.push(JSON.stringify(plan)); if (history.length > 50) history.shift(); };
function changed() {
  try { localStorage.setItem(KEY, JSON.stringify(plan)); } catch { /* penyimpanan penuh/diblokir */ }
  draw2d(); build3d(); syncPanel();
}

// ---------- Editor 2D ----------
const cv = $("plan2d"), ctx = cv.getContext("2d");
let view = { s: 60, ox: 30, oy: 30 };
const snap = (n) => Math.round(n * 10) / 10;
const toPlan = (e) => {
  const r = cv.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * (cv.width / r.width) - view.ox) / view.s, y: ((e.clientY - r.top) * (cv.height / r.height) - view.oy) / view.s };
};
function fit() {
  const b = bounds(plan.rooms);
  const w = Math.max(b.x1, +$("underlayW").value || 0, 10), h = Math.max(b.y1, underlay ? underlayH() : 0, 8);
  view.s = Math.min((cv.width - 60) / w, (cv.height - 60) / h);
}
const underlayH = () => (+$("underlayW").value * underlay.height) / underlay.width;

function draw2d() {
  const { s, ox, oy } = view, X = (x) => ox + x * s, Y = (y) => oy + y * s;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
  if (underlay) { ctx.globalAlpha = 0.45; ctx.drawImage(underlay, X(0), Y(0), +$("underlayW").value * s, underlayH() * s); ctx.globalAlpha = 1; }
  ctx.strokeStyle = "#e3e6e1"; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = ox % s; x < cv.width; x += s) { ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); }
  for (let y = oy % s; y < cv.height; y += s) { ctx.moveTo(0, y); ctx.lineTo(cv.width, y); }
  ctx.stroke();
  ctx.textAlign = "center"; ctx.font = "14px Poppins, sans-serif";
  for (const r of plan.rooms) {
    ctx.fillStyle = MATERIALS[ROOM_TYPES[r.type].floor][0] + (underlay ? "55" : "99");
    ctx.fillRect(X(r.x), Y(r.y), r.w * s, r.d * s);
    ctx.fillStyle = "#1e2323";
    ctx.fillText(ROOM_TYPES[r.type].label, X(r.x + r.w / 2), Y(r.y + r.d / 2) - 4);
    ctx.fillText(`${r.w.toFixed(1)} × ${r.d.toFixed(1)} m`, X(r.x + r.w / 2), Y(r.y + r.d / 2) + 14);
  }
  ctx.strokeStyle = "#1e2323"; ctx.lineWidth = Math.max(3, WALL_T * s); ctx.beginPath();
  for (const w of wallSegments(plan.rooms)) {
    if (w.dir === "h") { ctx.moveTo(X(w.a), Y(w.pos)); ctx.lineTo(X(w.b), Y(w.pos)); }
    else { ctx.moveTo(X(w.pos), Y(w.a)); ctx.lineTo(X(w.pos), Y(w.b)); }
  }
  ctx.stroke();
  for (const o of plan.openings) {
    const [w, h] = o.dir === "h" ? [o.w, WALL_T] : [WALL_T, o.w];
    ctx.fillStyle = o.type === "door" ? "#e8600c" : "#3b9ddd";
    ctx.fillRect(X(o.x - w / 2), Y(o.y - h / 2), w * s, h * s);
  }
  for (const f of plan.furniture) {
    const [w, d] = furnitureSize(f);
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.strokeStyle = "#6b7370"; ctx.lineWidth = 1.5;
    ctx.fillRect(X(f.x - w / 2), Y(f.y - d / 2), w * s, d * s); ctx.strokeRect(X(f.x - w / 2), Y(f.y - d / 2), w * s, d * s);
    ctx.fillStyle = "#6b7370"; ctx.font = "11px Poppins, sans-serif"; ctx.fillText(FURNITURE[f.type].label, X(f.x), Y(f.y) + 4);
  }
  if (selected) {
    const [x, y, w, h] = rectOf(selected);
    ctx.strokeStyle = "#e8600c"; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.strokeRect(X(x), Y(y), w * s, h * s); ctx.setLineDash([]);
  }
}

function rectOf(o) {
  if ("rot" in o) { const [w, d] = furnitureSize(o); return [o.x - w / 2, o.y - d / 2, w, d]; }
  if ("dir" in o) { const [w, h] = o.dir === "h" ? [o.w, 0.3] : [0.3, o.w]; return [o.x - w / 2, o.y - h / 2, w, h]; }
  return [o.x, o.y, o.w, o.d];
}
function hit(p) {
  const inside = (o) => { const [x, y, w, h] = rectOf(o); return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; };
  for (const list of [plan.openings, plan.furniture, plan.rooms]) {
    const found = [...list].reverse().find(inside);
    if (found) return found;
  }
  return null;
}

cv.addEventListener("pointerdown", (e) => {
  const p = toPlan(e);
  cv.setPointerCapture(e.pointerId);
  if (tool === "room") {
    snapshot();
    const r = room($("roomType").value, Math.max(0, snap(p.x)), Math.max(0, snap(p.y)), 0, 0);
    plan.rooms.push(r); selected = r; drag = { mode: "draw", r, x: r.x, y: r.y };
  } else if (tool === "door" || tool === "window") {
    const w = tool === "door" ? 0.9 : 1.4;
    const at = snapToWall(plan.rooms, p.x, p.y, w);
    if (!at) return ($("hint").textContent = "Ketuk tepat di garis dinding.");
    snapshot(); selected = { type: tool, x: at.x, y: at.y, dir: at.dir, w }; plan.openings.push(selected); changed();
  } else if (tool === "furniture") {
    snapshot(); selected = item($("furnType").value, snap(p.x), snap(p.y)); plan.furniture.push(selected); changed();
  } else {
    selected = hit(p);
    if (selected) drag = { mode: "move", dx: p.x - selected.x, dy: p.y - selected.y, before: JSON.stringify(plan), moved: false };
    draw2d(); syncPanel();
  }
});
cv.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const p = toPlan(e);
  if (drag.mode === "draw") {
    const x = Math.max(0, snap(p.x)), y = Math.max(0, snap(p.y));
    Object.assign(drag.r, { x: Math.min(x, drag.x), y: Math.min(y, drag.y), w: snap(Math.abs(x - drag.x)), d: snap(Math.abs(y - drag.y)) });
  } else {
    let x = snap(p.x - drag.dx), y = snap(p.y - drag.dy);
    if ("dir" in selected) {
      const at = snapToWall(plan.rooms, p.x, p.y, selected.w);
      if (!at) return;
      selected.dir = at.dir; x = at.x; y = at.y;
    }
    drag.moved = drag.moved || x !== selected.x || y !== selected.y;
    selected.x = x; selected.y = y;
  }
  draw2d();
});
function endDrag() {
  if (!drag) return;
  if (drag.mode === "draw") {
    if (drag.r.w < 0.8 || drag.r.d < 0.8) { plan = JSON.parse(history.pop()); selected = null; }
  } else if (drag.moved) history.push(drag.before);
  drag = null; changed();
}
cv.addEventListener("pointerup", endDrag);
cv.addEventListener("pointercancel", endDrag);

// ---------- Tampilan 3D ----------
const stage = $("stage3d");
let renderer, scene, camera, controls, group, render3d = () => {}, lowCut = null;
const geo = new THREE.BoxGeometry(1, 1, 1);
const mats = Object.fromEntries(Object.entries(MATERIALS).map(([k, [c, r]]) =>
  [k, new THREE.MeshStandardMaterial({ color: c, roughness: r, transparent: k === "glass", opacity: k === "glass" ? 0.35 : 1 })]));

function init3d() {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color("#4a505a");
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  controls = new OrbitControls(camera, renderer.domElement);
  scene.add(new THREE.HemisphereLight("#ffffff", "#8a7a66", 1.5));
  const sun = new THREE.DirectionalLight("#fff1dd", 2);
  sun.position.set(-6, 14, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 60 });
  scene.add(sun);
  group = new THREE.Group(); scene.add(group);
  render3d = () => renderer.render(scene, camera);
  controls.addEventListener("change", render3d);
  new ResizeObserver(() => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); render3d();
  }).observe(stage);
}
function build3d() {
  if (!renderer) return;
  group.clear();
  for (const b of buildScene(plan, +$("cut").value)) {
    const m = new THREE.Mesh(geo, mats[b.m]);
    m.scale.set(b.w, b.h, b.d); m.position.set(b.x, b.z + b.h / 2, b.y);
    m.castShadow = b.m !== "glass"; m.receiveShadow = true;
    group.add(m);
  }
  render3d();
}
function setView(name) {
  if (!renderer) return;
  camera.fov = name === "eye" ? 70 : 30;
  if (name !== "eye" && lowCut !== null) { $("cut").value = lowCut; lowCut = null; build3d(); }
  const b = bounds(plan.rooms), cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
  const r = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2;
  const dist = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);
  controls.target.set(cx, 0.5, cz);
  if (name === "eye") {
    const living = plan.rooms.find((x) => x.type === "keluarga") || plan.rooms[0];
    if (!living) return;
    lowCut ??= $("cut").value;
    $("cut").value = plan.height; build3d();
    camera.position.set(living.x + living.w - 0.3, 1.55, living.y + living.d - 0.3);
    controls.target.set(living.x + living.w * 0.3, 1.1, living.y + living.d * 0.3);
  } else {
    const az = 0.6, el = name === "top" ? 1.55 : 0.9;
    camera.position.set(cx + dist * Math.cos(el) * Math.sin(name === "top" ? 0 : az), dist * Math.sin(el), cz + dist * Math.cos(el) * Math.cos(name === "top" ? 0 : az));
  }
  camera.updateProjectionMatrix(); controls.update(); render3d();
}

// ---------- Panel ----------
function download(name, href) { const a = document.createElement("a"); a.download = name; a.href = href; a.click(); }
function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  download(name, url); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function syncPanel() {
  const r = selected && "d" in selected ? selected : null;
  $("roomProps").hidden = !r;
  if (r) { $("selW").value = r.w; $("selD").value = r.d; }
  $("selTools").hidden = !selected;
  $("rotate").hidden = !(selected && "rot" in selected);
}
function setTool(t) {
  tool = t;
  document.querySelectorAll("[data-tool]").forEach((b) => b.classList.toggle("active", b.dataset.tool === t));
  $("hint").textContent = { select: "Ketuk objek untuk memilih, geser untuk memindah.", room: "Tarik di grid untuk menggambar ruangan (1 kotak = 1 m).", door: "Ketuk garis dinding untuk memasang pintu.", window: "Ketuk garis dinding untuk memasang jendela.", furniture: "Ketuk denah untuk meletakkan furnitur." }[t];
}
function removeSelected() {
  if (!selected) return;
  snapshot();
  for (const k of ["rooms", "openings", "furniture"]) plan[k] = plan[k].filter((o) => o !== selected);
  selected = null; changed();
}
function replacePlan(p) { snapshot(); plan = p; selected = null; fit(); changed(); setView("iso"); }

$("roomType").innerHTML = Object.entries(ROOM_TYPES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("");
$("furnType").innerHTML = Object.entries(FURNITURE).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("");
document.querySelectorAll("[data-tool]").forEach((b) => b.addEventListener("click", () => setTool(b.dataset.tool)));
document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
$("roomType").addEventListener("change", () => setTool("room"));
$("furnType").addEventListener("change", () => setTool("furniture"));
for (const [id, key] of [["selW", "w"], ["selD", "d"]]) $(id).addEventListener("change", (e) => {
  const v = +e.target.value;
  if (!selected || !(v >= 0.8 && v <= 50)) return syncPanel();
  snapshot(); selected[key] = snap(v); changed();
});
$("rotate").addEventListener("click", () => { snapshot(); selected.rot = (selected.rot + 90) % 360; changed(); });
$("delete").addEventListener("click", removeSelected);
$("undo").addEventListener("click", () => { if (history.length) { plan = JSON.parse(history.pop()); selected = null; changed(); } });
$("sample").addEventListener("click", () => replacePlan(structuredClone(SAMPLE)));
$("clear").addEventListener("click", () => replacePlan(empty()));
$("cut").addEventListener("input", build3d);
$("underlayW").addEventListener("input", () => { fit(); draw2d(); });
$("sketch").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => { underlay = img; fit(); draw2d(); setTool("room"); URL.revokeObjectURL(img.src); };
  img.src = URL.createObjectURL(file);
});
$("open").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  let p = null;
  try { p = valid(JSON.parse(await file.text())); } catch { /* bukan JSON */ }
  e.target.value = "";
  if (p) replacePlan(p); else alert("File denah tidak dikenali.");
});
$("save").addEventListener("click", () => downloadText("denah.json", JSON.stringify(plan, null, 1)));
$("png").addEventListener("click", () => {
  if (!renderer) return;
  render3d();
  const c = document.createElement("canvas"), src = renderer.domElement, g = c.getContext("2d");
  c.width = src.width; c.height = src.height; g.drawImage(src, 0, 0);
  g.fillStyle = "#fff"; g.font = `${Math.round(c.width / 50)}px Poppins, sans-serif`;
  g.fillText("Ilustrasi desain — Renov BSI", c.width / 60, c.height - c.width / 60);
  download("usulan-3d.png", c.toDataURL("image/png"));
});
$("blender").addEventListener("click", () => {
  const lights = plan.rooms.filter((r) => r.type !== "teras").map((r) => [r.x + r.w / 2, r.y + r.d / 2, r.w * r.d]);
  downloadText("planner.py", blenderScript(plan, buildScene(plan, +$("cut").value), lights, bounds(plan.rooms)));
});
document.addEventListener("keydown", (e) => {
  if (/INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.key === "Delete" || e.key === "Backspace") removeSelected();
});

try { init3d(); } catch (e) { console.error(e); stage.textContent = "Perangkat ini tidak mendukung tampilan 3D (WebGL)."; }
setTool("select"); fit(); changed(); setView("iso");
