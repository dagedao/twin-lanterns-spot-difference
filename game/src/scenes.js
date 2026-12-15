// Twin Lanterns — six hand-drawn vector scenes. Each painter draws the same
// picture twice: variant 0 is the original, variant 1 quietly applies that
// level's differences. Animation time `t` is shared by both panels, so waves,
// lanterns and stars move in perfect sync and only the planted differences
// ever disagree. Panel space is 600 x 450.

export const PANEL_W = 600;
export const PANEL_H = 450;

/* ---------------- tiny drawing helpers ---------------- */

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = "round"; c.stroke();
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function cloud(c, x, y, s, fill) {
  c.fillStyle = fill;
  ell(c, x, y, 34 * s, 15 * s, fill);
  ell(c, x - 26 * s, y + 5 * s, 24 * s, 11 * s, fill);
  ell(c, x + 27 * s, y + 5 * s, 26 * s, 12 * s, fill);
  ell(c, x + 2 * s, y - 9 * s, 22 * s, 13 * s, fill);
}
function gull(c, x, y, s, flap) {
  c.beginPath();
  c.moveTo(x - 13 * s, y + Math.sin(flap) * 3 * s);
  c.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y);
  c.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 13 * s, y + Math.cos(flap) * 3 * s);
  c.strokeStyle = "rgba(40,50,80,.75)"; c.lineWidth = 2.2 * s; c.lineCap = "round"; c.stroke();
}
function star4(c, x, y, r, fill, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  poly(c, [[0, -r], [r * .28, -r * .28], [r, 0], [r * .28, r * .28], [0, r], [-r * .28, r * .28], [-r, 0], [-r * .28, -r * .28]], fill);
  c.restore();
}
function pine(c, x, y, s, dark = "#1e4d3a", lite = "#2c6b4c") {
  c.fillStyle = "#5a3d26"; c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
  poly(c, [[x, y - 78 * s], [x - 24 * s, y - 34 * s], [x + 24 * s, y - 34 * s]], dark);
  poly(c, [[x, y - 62 * s], [x - 28 * s, y - 14 * s], [x + 28 * s, y - 14 * s]], lite);
  poly(c, [[x, y - 78 * s], [x - 10 * s, y - 52 * s], [x + 10 * s, y - 52 * s]], "rgba(255,255,255,.35)");
}
function lampPost(c, x, y, s, glow) {
  line(c, x, y, x, y - 74 * s, "#26324a", 5 * s);
  circ(c, x, y - 82 * s, 17 * s, glow);
  rr(c, x - 9 * s, y - 94 * s, 18 * s, 24 * s, 5 * s);
  c.fillStyle = "#ffe9b0"; c.fill();
  c.strokeStyle = "#26324a"; c.lineWidth = 2.4 * s; c.stroke();
  poly(c, [[x - 13 * s, y - 94 * s], [x + 13 * s, y - 94 * s], [x, y - 106 * s]], "#26324a");
}
function windowPane(c, x, y, w, h, lit) {
  rr(c, x, y, w, h, 3);
  c.fillStyle = lit ? "#ffd97a" : "#33415e"; c.fill();
  c.strokeStyle = "rgba(30,30,50,.55)"; c.lineWidth = 2; c.stroke();
  line(c, x + w / 2, y + 2, x + w / 2, y + h - 2, "rgba(30,30,50,.45)", 2);
  line(c, x + 2, y + h / 2, x + w - 2, y + h / 2, "rgba(30,30,50,.45)", 2);
  if (lit) { c.fillStyle = "rgba(255,240,190,.5)"; c.fillRect(x + 3, y + 3, w / 2 - 4, h / 2 - 4); }
}
function flower(c, x, y, s, petal, center = "#ffd23e") {
  line(c, x, y + 16 * s, x, y, "#2e7d46", 3 * s);
  ell(c, x - 7 * s, y + 10 * s, 7 * s, 3.4 * s, "#3f9e57", -0.6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ell(c, x + Math.cos(a) * 7 * s, y + Math.sin(a) * 7 * s, 6 * s, 4.4 * s, petal, a);
  }
  circ(c, x, y, 4.4 * s, center);
}
function cat(c, x, y, s, body, bow) {
  ell(c, x, y, 26 * s, 15 * s, body);                       // loaf body
  circ(c, x - 20 * s, y - 13 * s, 13 * s, body);            // head
  poly(c, [[x - 31 * s, y - 20 * s], [x - 28 * s, y - 34 * s], [x - 20 * s, y - 24 * s]], body);
  poly(c, [[x - 16 * s, y - 25 * s], [x - 10 * s, y - 35 * s], [x - 7 * s, y - 20 * s]], body);
  c.beginPath();                                            // tail curl
  c.moveTo(x + 24 * s, y + 4 * s);
  c.quadraticCurveTo(x + 42 * s, y + 2 * s, x + 38 * s, y - 16 * s);
  c.strokeStyle = body; c.lineWidth = 7 * s; c.lineCap = "round"; c.stroke();
  circ(c, x - 24 * s, y - 14 * s, 1.9 * s, "#22263a");      // eyes, sleepy
  circ(c, x - 14 * s, y - 14 * s, 1.9 * s, "#22263a");
  poly(c, [[x - 20 * s, y - 9 * s], [x - 17 * s, y - 9 * s], [x - 18.5 * s, y - 6.5 * s]], "#ff8fab");
  if (bow) {
    poly(c, [[x - 10 * s, y - 30 * s], [x - 20 * s, y - 37 * s], [x - 20 * s, y - 23 * s]], "#ff5d7e");
    poly(c, [[x - 10 * s, y - 30 * s], [x, y - 37 * s], [x, y - 23 * s]], "#ff5d7e");
    circ(c, x - 10 * s, y - 30 * s, 3.4 * s, "#d63d5f");
  }
}

/* ---------------- Level 1 · Harbor Dawn ---------------- */

function paintHarbor(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, 450, [[0, "#7fb2e0"], [0.42, "#f6c98b"], [0.62, "#f9e2b8"], [1, "#f9e2b8"]]);
  c.fillRect(0, 0, 600, 450);
  circ(c, 118, 96, 46, "rgba(255,214,130,.45)");
  circ(c, 118, 96, 32, "#ffd97a");
  const drift = (t * 4) % 700;
  cloud(c, 250 + drift * 0.12, 62, 1, "rgba(255,248,235,.92)");
  cloud(c, 470, 48, 0.8, "rgba(255,244,226,.85)");
  cloud(c, 60, 150, 0.65, "rgba(255,240,220,.7)");
  // distant hills + shore houses
  poly(c, [[0, 252], [90, 205], [190, 238], [290, 208], [400, 244], [600, 222], [600, 285], [0, 285]], "#7d9db8");
  const houseCols = ["#e88ca0", "#f2d492", "#9fd0c9", "#e8a87c", "#b8c7e8"];
  for (let i = 0; i < 5; i++) {
    const hx = 18 + i * 52, hy = 238 - (i % 2) * 8;
    c.fillStyle = houseCols[i]; c.fillRect(hx, hy, 40, 34);
    poly(c, [[hx - 4, hy], [hx + 44, hy], [hx + 20, hy - 18]], "#8a4b3a");
    windowPane(c, hx + 6, hy + 8, 11, 13, i % 2 === 0);
    windowPane(c, hx + 23, hy + 8, 11, 13, i % 2 === 1);
  }
  // sea
  c.fillStyle = grad(c, 0, 272, 0, 450, [[0, "#4d94b8"], [0.5, "#2f749e"], [1, "#1d5a80"]]);
  c.fillRect(0, 272, 600, 178);
  const r = rng(41);
  for (let i = 0; i < 46; i++) {
    const wx = r() * 600, wy = 282 + r() * 130, wl = 14 + r() * 30;
    const shimmer = 0.25 + 0.3 * Math.abs(Math.sin(t * 1.6 + i));
    line(c, wx, wy, wx + wl, wy, `rgba(255,240,200,${shimmer.toFixed(2)})`, 2.4);
  }
  ell(c, 118, 300, 42, 7, "rgba(255,205,110,.4)");
  ell(c, 118, 322, 30, 5, "rgba(255,205,110,.3)");
  // lighthouse on rocks (right)
  poly(c, [[452, 450], [478, 330], [540, 318], [585, 360], [600, 450]], "#5d6b82");
  poly(c, [[478, 330], [540, 318], [560, 352], [492, 362]], "#76859e");
  c.save();
  c.beginPath(); c.moveTo(498, 322); c.lineTo(506, 168); c.lineTo(538, 168); c.lineTo(546, 322); c.closePath(); c.clip();
  c.fillStyle = "#f6f1e6"; c.fillRect(494, 160, 56, 166);
  c.fillStyle = "#d64545";
  c.fillRect(494, 196, 56, 26); c.fillRect(494, 252, 56, 26);
  c.restore();
  c.strokeStyle = "rgba(40,45,70,.5)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(498, 322); c.lineTo(506, 168); c.lineTo(538, 168); c.lineTo(546, 322); c.stroke();
  windowPane(c, 514, 176, 16, 20, !v);            // DIFF: lamp-room window goes dark
  rr(c, 502, 132, 40, 36, 5); c.fillStyle = "#2c3550"; c.fill();
  circ(c, 522, 150, 11, "#ffe9a0");
  circ(c, 522, 150, 20, "rgba(255,233,160,.35)");
  poly(c, [[496, 134], [548, 134], [522, 108]], "#d64545");
  circ(c, 522, 104, 5, "#2c3550");
  // sailboat (left-center), gentle bob
  const bob = Math.sin(t * 1.3) * 3;
  c.save(); c.translate(196, 322 + bob); c.rotate(Math.sin(t * 1.3 + 0.6) * 0.016);
  line(c, 0, 6, 0, -118, "#6b4429", 5);
  poly(c, [[4, -112], [4, -16], [66, -16]], "#fff8ea");                 // main sail
  poly(c, [[4, -86], [21, -86], [40, -58], [4, -58]], v ? "#ff7a59" : "#2aa7a0"); // DIFF sail stripe
  poly(c, [[-4, -104], [-4, -16], [-52, -16]], "#fdeec9");              // jib
  poly(c, [[0, -118], [26, -110], [0, -102]], "#ffb84d");               // pennant
  poly(c, [[-64, 0], [72, 0], [54, 30], [-42, 30]], "#8a4b3a");        // hull
  poly(c, [[-64, 0], [72, 0], [66, 10], [-56, 10]], "#a85f47");
  circ(c, -28, 16, 6, "#ffd97a"); circ(c, 2, 16, 6, "#ffd97a"); circ(c, 32, 16, 6, "#ffd97a");
  c.restore();
  ell(c, 196, 362 + bob * 0.4, 76, 8, "rgba(255,255,255,.28)");
  // little rowboat
  c.save(); c.translate(392, 386 + Math.sin(t * 1.7 + 2) * 2.4);
  poly(c, [[-44, 0], [46, 0], [32, 20], [-30, 20]], "#2c7d8f");
  c.fillStyle = "#3fa3b8"; c.fillRect(-44, -4, 90, 7);
  line(c, -8, -2, -34, -20, "#8a6238", 4); line(c, 14, -2, 40, -20, "#8a6238", 4);
  c.restore();
  // buoy
  c.save(); c.translate(330, 344 + Math.sin(t * 2 + 1) * 2.6);
  poly(c, [[-15, 14], [15, 14], [8, -16], [-8, -16]], "#f6f1e6");
  c.fillStyle = v ? "#3d7bd6" : "#d64545"; c.fillRect(-12, -4, 24, 10);  // DIFF buoy band
  circ(c, 0, -22, 5, "#ffd23e");
  c.restore();
  ell(c, 330, 366, 30, 5, "rgba(255,255,255,.3)");
  // dock foreground
  c.fillStyle = "#7a5233"; c.fillRect(0, 404, 600, 46);
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? "#845a38" : "#75502f"; c.fillRect(i * 50, 404, 48, 46); }
  line(c, 0, 404, 600, 404, "#5d3d24", 4);
  for (let i = 0; i < 12; i++) circ(c, i * 50 + 8, 414, 2.4, "#4c331e");
  // barrels & crates on the dock
  const barrel = (x, y) => {
    rr(c, x - 15, y - 38, 30, 38, 7); c.fillStyle = "#9a6a3f"; c.fill();
    c.strokeStyle = "#6b4429"; c.lineWidth = 2.4; c.stroke();
    line(c, x - 15, y - 27, x + 15, y - 27, "#5d3d24", 3.4);
    line(c, x - 15, y - 11, x + 15, y - 11, "#5d3d24", 3.4);
    ell(c, x, y - 38, 15, 4.6, "#b98a55");
  };
  barrel(66, 408);
  if (!v) barrel(104, 408);                                              // DIFF: a barrel vanishes
  rr(c, 452, 368, 42, 38, 3); c.fillStyle = "#a87948"; c.fill();
  c.strokeStyle = "#6b4429"; c.lineWidth = 2.4; c.stroke();
  line(c, 452, 368, 494, 406, "#6b4429", 2.4); line(c, 494, 368, 452, 406, "#6b4429", 2.4);
  circ(c, 466, 362, 9, "#ff8a5c"); circ(c, 484, 360, 9, "#ffb84d"); circ(c, 475, 350, 9, "#ff6b8a");
  lampPost(c, 300, 408, 0.92, "rgba(255,220,150,.28)");
  lampPost(c, 560, 408, 0.92, "rgba(255,220,150,.28)");
  // gulls
  gull(c, 330, 84, 1, t * 5);
  gull(c, 382, 116, 0.8, t * 5 + 2);
  gull(c, 268, 128, 0.7, t * 5 + 4);
  if (v) gull(c, 438, 74, 0.95, t * 5 + 1);                              // DIFF: extra gull
}

/* ---------------- Level 2 · Bakery Window ---------------- */

function paintBakery(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, 450, [[0, "#f7e3c3"], [1, "#eed3ac"]]);
  c.fillRect(0, 0, 600, 450);
  // brick hints
  c.strokeStyle = "rgba(180,120,80,.25)"; c.lineWidth = 2;
  for (let y = 24; y < 450; y += 30) line(c, 0, y, 600, y, "rgba(180,120,80,.18)", 2);
  // shopfront
  rr(c, 52, 66, 496, 344, 14); c.fillStyle = "#7a4a35"; c.fill();
  rr(c, 64, 78, 472, 320, 10); c.fillStyle = "#fff3da"; c.fill();
  // sign
  rr(c, 150, 22, 300, 52, 14); c.fillStyle = "#5d3a2a"; c.fill();
  c.strokeStyle = "#ffb84d"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#ffe3ae"; c.font = "800 30px Georgia, serif"; c.textAlign = "center";
  c.fillText("CRUMB & CO.", 300, 58);
  circ(c, 176, 48, 5, "#ffb84d"); circ(c, 424, 48, 5, "#ffb84d");
  // awning with stripes
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? "#fff6e8" : "#d64545";
    if (v && i === 8) c.fillStyle = "#fff6e8";                           // DIFF: stripe loses its red
    poly(c, [[64 + i * 39.3, 92], [64 + (i + 1) * 39.3, 92], [58 + (i + 1) * 39.3, 136], [58 + i * 39.3, 136]], c.fillStyle);
    ell(c, 58 + i * 39.3 + 19.6, 136, 19.6, 9, c.fillStyle);
  }
  // window interior
  rr(c, 84, 150, 330, 236, 8); c.fillStyle = "#fdeec9"; c.fill();
  c.strokeStyle = "#7a4a35"; c.lineWidth = 5; c.stroke();
  // shelves of bread
  const loaf = (x, y, s, col) => {
    ell(c, x, y, 26 * s, 14 * s, col);
    c.strokeStyle = "rgba(120,70,30,.6)"; c.lineWidth = 2.4 * s;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + i * 13 * s - 5 * s, y - 8 * s); c.lineTo(x + i * 13 * s + 3 * s, y - 2 * s); c.stroke(); }
  };
  const croissant = (x, y, s) => {
    c.beginPath(); c.arc(x, y, 15 * s, Math.PI * 0.15, Math.PI * 0.95);
    c.strokeStyle = "#d99a4e"; c.lineWidth = 10 * s; c.lineCap = "round"; c.stroke();
    c.beginPath(); c.arc(x, y, 15 * s, Math.PI * 0.15, Math.PI * 0.95);
    c.strokeStyle = "rgba(140,85,35,.55)"; c.lineWidth = 2.4 * s; c.stroke();
  };
  const shelf = (y) => { c.fillStyle = "#a87948"; c.fillRect(96, y, 306, 8); c.fillStyle = "#8a6238"; c.fillRect(96, y + 8, 306, 4); };
  loaf(140, 196, 1, "#e0aa63"); loaf(206, 196, 0.9, "#c98d4b"); croissant(272, 198, 1); croissant(330, 198, 0.9); loaf(378, 196, 0.85, "#e8bc7d");
  shelf(212);
  // cakes row
  const cake = (x, y, icing, cherry) => {
    rr(c, x - 30, y - 26, 60, 26, 5); c.fillStyle = "#f7d9a8"; c.fill();
    rr(c, x - 30, y - 34, 60, 14, 6); c.fillStyle = icing; c.fill();
    for (let i = 0; i < 4; i++) circ(c, x - 20 + i * 13, y - 19, 4.6, icing);
    if (cherry) { circ(c, x, y - 40, 7, "#d63d5f"); line(c, x, y - 46, x + 6, y - 54, "#2e7d46", 2.4); }
    ell(c, x, y + 3, 38, 6, "#d8c9ae");
  };
  cake(142, 272, "#ff8fab", !v);                                         // DIFF: cherry missing
  cake(238, 272, "#8a5a3b", true);
  cake(334, 272, "#a7d7a0", true);
  shelf(280);
  // jars row
  const jar = (x, y, fillCol) => {
    rr(c, x - 16, y - 38, 32, 38, 7); c.fillStyle = "rgba(200,230,240,.65)"; c.fill();
    rr(c, x - 13, y - 26, 26, 23, 5); c.fillStyle = fillCol; c.fill();
    rr(c, x - 17, y - 46, 34, 10, 4); c.fillStyle = "#b03a3a"; c.fill();
    circ(c, x - 6, y - 16, 4, "rgba(255,255,255,.65)");
  };
  jar(128, 356, "#e2543e"); jar(186, 356, v ? "#7a4fd0" : "#f2a03d");    // DIFF: jam turns purple
  jar(244, 356, "#c94f7c"); jar(302, 356, "#8a5a3b");
  // cupcakes
  const cupcake = (x, y, icing) => {
    poly(c, [[x - 15, y], [x + 15, y], [x + 10, y + 20], [x - 10, y + 20]], "#e8a87c");
    circ(c, x - 9, y - 4, 9, icing); circ(c, x + 9, y - 4, 9, icing); circ(c, x, y - 13, 10, icing);
    circ(c, x, y - 24, 4.6, "#d63d5f");
  };
  cupcake(362, 336, "#ff8fab"); cupcake(398, 336, "#a7d7a0");
  shelf(362);
  // door (right)
  rr(c, 436, 150, 84, 236, 8); c.fillStyle = "#2c7d8f"; c.fill();
  c.strokeStyle = "#1d5a68"; c.lineWidth = 4; c.stroke();
  windowPane(c, 452, 166, 52, 74, true);
  circ(c, 506, 282, 6, "#ffd23e");
  rr(c, 448, 330, 60, 34, 4); c.fillStyle = "#1d5a68"; c.fill();
  c.fillStyle = "#ffe3ae"; c.font = "700 15px Georgia, serif"; c.fillText("OPEN", 478, 352);
  // hanging sign + string lights
  const r = rng(7);
  for (let i = 0; i < 14; i++) {
    const x = 70 + i * 35.4, y = 146 + Math.sin(i / 13 * Math.PI) * 12;
    const cols = ["#ffb84d", "#ff6b8a", "#3fd0c9", "#ffe97a"];
    circ(c, x, y, 8, "rgba(255,220,150,.35)");
    circ(c, x, y, 4.4, cols[i % 4]);
  }
  // menu board on pavement
  poly(c, [[96, 450], [116, 382], [176, 382], [196, 450]], "#4a3628");
  rr(c, 112, 388, 68, 52, 4); c.fillStyle = "#33413a"; c.fill();
  c.fillStyle = "#fff6e8"; c.font = "700 13px Georgia, serif"; c.textAlign = "left";
  c.fillText("TODAY", 122, 406);
  c.font = "600 12px Georgia, serif";
  c.fillText(v ? "pie … 8" : "pie … 3", 122, 424);                        // DIFF: price changes
  c.fillText("tea … 2", 122, 438);
  // cat on the step, plant pots
  cat(c, 330, 416, 1.05, "#e8913d", !v);                                 // DIFF: bow missing
  const pot = (x, y, petal) => {
    poly(c, [[x - 18, y], [x + 18, y], [x + 13, y + 30], [x - 13, y + 30]], "#b85c38");
    c.fillStyle = "#9a4a2c"; c.fillRect(x - 20, y - 7, 40, 9);
    flower(c, x - 8, y - 26, 0.9, petal); flower(c, x + 9, y - 34, 1, petal); flower(c, x, y - 16, 0.8, petal);
  };
  pot(238, 414, "#ff6b8a");
  pot(472, 414, v ? "#3d7bd6" : "#ffb84d");                              // DIFF: flowers turn blue
  // pavement
  c.fillStyle = "#c9b18c";
  c.fillRect(0, 440, 600, 10);
  void r; void t;
}

/* ---------------- Level 3 · Greenhouse Garden ---------------- */

function paintGarden(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, 450, [[0, "#bfe8d8"], [0.55, "#e8f6da"], [1, "#d9efc4"]]);
  c.fillRect(0, 0, 600, 450);
  // sun rays through glass
  c.save(); c.globalAlpha = 0.16; c.fillStyle = "#fff3b0";
  for (let i = 0; i < 4; i++) poly(c, [[90 + i * 130, 0], [150 + i * 130, 0], [90 + i * 130, 450], [10 + i * 130, 450]], "#fff3b0");
  c.restore();
  circ(c, 520, 64, 30, "#ffd97a"); circ(c, 520, 64, 44, "rgba(255,217,122,.4)");
  // greenhouse glass arcs
  c.strokeStyle = "rgba(90,150,140,.55)"; c.lineWidth = 5;
  for (const rad of [150, 230, 310]) { c.beginPath(); c.arc(300, 470, rad, Math.PI, Math.PI * 2); c.stroke(); }
  c.strokeStyle = "rgba(90,150,140,.35)"; c.lineWidth = 3;
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    line(c, 300 + Math.cos(a) * 150, 470 + Math.sin(a) * 150, 300 + Math.cos(a) * 310, 470 + Math.sin(a) * 310, "rgba(90,150,140,.35)", 3);
  }
  // back hedge
  for (let i = 0; i < 9; i++) circ(c, 36 + i * 66, 300 + (i % 2) * 14, 44, i % 2 ? "#4c9a5f" : "#3f8a52");
  c.fillStyle = "#35734a"; c.fillRect(0, 322, 600, 128);
  c.fillStyle = "#2e6b42"; c.fillRect(0, 392, 600, 58);
  // stone path
  const r = rng(19);
  for (let i = 0; i < 6; i++) ell(c, 300 + (r() - 0.5) * 26, 348 + i * 18, 44 - i * 2, 10, i % 2 ? "#cfc4ae" : "#bfb198");
  // fountain (center-left)
  ell(c, 168, 352, 74, 20, "#8fb8c9");
  ell(c, 168, 346, 74, 20, "#bfe3f2");
  c.fillStyle = "#7ba7bd"; c.fillRect(160, 296, 16, 48);
  ell(c, 168, 296, 34, 11, "#bfe3f2");
  circ(c, 168, 278, 9, "#7ba7bd");
  c.strokeStyle = "rgba(120,200,235,.85)"; c.lineWidth = 3.4; c.lineCap = "round";
  for (const dx of [-30, -14, 14, 30]) {
    c.beginPath(); c.moveTo(168, 282);
    c.quadraticCurveTo(168 + dx * 1.15, 292 + Math.sin(t * 6 + dx) * 2, 168 + dx * 1.7, 340);
    c.stroke();
  }
  circ(c, 196, 322, 4, "#e8f7ff"); circ(c, 140, 330, 3.4, "#e8f7ff");
  // big leafy plants
  const bigLeaf = (x, y, s, col) => {
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.42;
      ell(c, x + Math.cos(a) * 34 * s, y + Math.sin(a) * 34 * s, 34 * s, 13 * s, col, a);
    }
    circ(c, x, y, 9 * s, "#2e6b42");
  };
  bigLeaf(66, 330, 1.05, "#2f9e63");
  bigLeaf(540, 322, v ? 0.72 : 1.0, "#35a86b");                          // DIFF: plant shrinks
  bigLeaf(452, 356, 0.8, "#278a54");
  // flower beds
  const cols = ["#ff6b8a", "#ffb84d", "#c792ff", "#ff8a5c", "#fff1f6"];
  const bed = (x0, y, n, seed) => {
    const rr2 = rng(seed);
    for (let i = 0; i < n; i++) flower(c, x0 + i * 30 + rr2() * 8, y + rr2() * 12, 0.95, cols[Math.floor(rr2() * cols.length)]);
  };
  bed(36, 398, 6, 31);
  bed(392, 404, 6, 47);
  if (!v) flower(c, 262, 412, 1.15, "#ff5d7e");                          // DIFF: one flower missing
  flower(c, 300, 420, 1, "#ffb84d"); flower(c, 338, 414, 1.05, "#c792ff");
  // pots row (right bench)
  c.fillStyle = "#8a6238"; c.fillRect(420, 300, 150, 10);
  c.fillRect(432, 310, 10, 34); c.fillRect(548, 310, 10, 34);
  const pot = (x, stripe) => {
    poly(c, [[x - 17, 266], [x + 17, 266], [x + 12, 300], [x - 12, 300]], "#c06a42");
    c.fillStyle = "#a55735"; c.fillRect(x - 19, 258, 38, 10);
    if (stripe) { c.fillStyle = "#ffe3ae"; c.fillRect(x - 15, 280, 30, 6); }
    flower(c, x, 240, 0.9, "#ff8fab");
  };
  pot(452, false); pot(502, v); pot(550, false);                         // DIFF: middle pot gains a stripe
  // watering can
  c.save(); c.translate(96, 420);
  rr(c, -24, -30, 48, 32, 8); c.fillStyle = v ? "#d64545" : "#2c9db8"; c.fill(); // DIFF: can turns red
  poly(c, [[22, -24], [48, -38], [52, -30], [26, -12]], v ? "#b03a3a" : "#1d7d96");
  ell(c, 52, -34, 7, 5, "#8a8f9a", -0.5);
  c.beginPath(); c.arc(-26, -18, 13, Math.PI * 0.4, Math.PI * 1.55);
  c.strokeStyle = v ? "#b03a3a" : "#1d7d96"; c.lineWidth = 6; c.stroke();
  c.restore();
  // butterflies (animated, in sync)
  const butterfly = (x, y, s, col, ph) => {
    const flap = Math.abs(Math.sin(t * 9 + ph)) * 0.75 + 0.25;
    ell(c, x - 11 * s * flap, y - 5 * s, 12 * s * flap, 8 * s, col, -0.5);
    ell(c, x + 11 * s * flap, y - 5 * s, 12 * s * flap, 8 * s, col, 0.5);
    ell(c, x - 9 * s * flap, y + 6 * s, 9 * s * flap, 6.4 * s, col, 0.5);
    ell(c, x + 9 * s * flap, y + 6 * s, 9 * s * flap, 6.4 * s, col, -0.5);
    ell(c, x, y, 3.4 * s, 11 * s, "#33304d");
    circ(c, x, y - 12 * s, 4 * s, "#33304d");
  };
  butterfly(210 + Math.sin(t * 0.9) * 16, 168 + Math.cos(t * 1.3) * 10, 1.05, v ? "#ff8a3d" : "#7a6ff0", 0); // DIFF colour
  butterfly(430 + Math.cos(t * 0.7) * 14, 128 + Math.sin(t * 1.1) * 9, 0.9, "#ff6b8a", 2);
  // bird on the fountain + snail
  if (!v) {
    ell(c, 128, 332, 15, 10.5, "#4a90d9", -0.25);
    circ(c, 116, 324, 8.4, "#5aa2e6");
    poly(c, [[108, 324], [98, 327], [108, 330]], "#ffb84d");
    circ(c, 114, 322, 2, "#22263a");
    poly(c, [[140, 336], [158, 342], [140, 344]], "#3570b8");
    ell(c, 122, 338, 12, 6, "#dceeff");
  }                                                                      // DIFF: bird flies away
  if (v) {
    ell(c, 520, 428, 17, 8, "#a8c686");
    circ(c, 504, 414, 13, "#e8a87c");
    c.beginPath(); c.arc(504, 414, 8, 0, Math.PI * 2); c.strokeStyle = "#b85c38"; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(504, 414, 3.6, 0, Math.PI * 2); c.stroke();
    line(c, 534, 420, 540, 406, "#a8c686", 3.4); circ(c, 540, 404, 3.4, "#33304d");
  }                                                                      // DIFF: snail appears
  // hanging planters
  for (const hx of [120, 300, 470]) {
    line(c, hx, 0, hx, 66, "rgba(90,70,40,.7)", 3);
    poly(c, [[hx - 24, 66], [hx + 24, 66], [hx + 15, 94], [hx - 15, 94]], "#b85c38");
    for (let i = 0; i < 5; i++) {
      const vx = hx - 20 + i * 10;
      c.beginPath(); c.moveTo(vx, 70);
      c.quadraticCurveTo(vx + 5, 104, vx + Math.sin(t * 1.4 + i) * 4, 126 + (i % 3) * 12);
      c.strokeStyle = "#2f9e63"; c.lineWidth = 3.4; c.stroke();
      ell(c, vx + 4, 108 + (i % 3) * 10, 7, 4, "#35a86b", 0.6);
    }
    flower(c, hx - 10, 58, 0.8, "#ffb84d"); flower(c, hx + 12, 56, 0.85, "#ff6b8a");
  }
}

/* ---------------- Level 4 · Night Market ---------------- */

function paintMarket(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, 450, [[0, "#1b1e4a"], [0.55, "#33255e"], [1, "#4a2c5e"]]);
  c.fillRect(0, 0, 600, 450);
  const r = rng(97);
  for (let i = 0; i < 90; i++) {
    const sx = r() * 600, sy = r() * 230, tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 1.7));
    circ(c, sx, sy, r() * 1.7 + 0.6, `rgba(255,246,220,${tw.toFixed(2)})`);
  }
  if (v) star4(c, 392, 66, 13, "#ffe97a", t * 0.4);                      // DIFF: one bright star appears
  // crescent moon
  circ(c, 84, 70, 34, "#f7ead0");
  circ(c, v ? 66 : 102, 60, 30, "#232257");                              // DIFF: crescent flips
  circ(c, 74, 84, 5, "rgba(190,170,140,.5)"); circ(c, 92, 52, 4, "rgba(190,170,140,.45)");
  // rooftops silhouette
  poly(c, [[0, 250], [0, 190], [70, 160], [140, 192], [210, 166], [300, 196], [390, 162], [470, 194], [540, 168], [600, 196], [600, 250]], "#241b45");
  for (let i = 0; i < 16; i++) windowPane(c, 24 + i * 36, 206 + (i % 3) * 12, 13, 16, i % 4 !== 2);
  // ground
  c.fillStyle = "#3a2a52"; c.fillRect(0, 356, 600, 94);
  c.fillStyle = "#463463"; c.fillRect(0, 356, 600, 10);
  const r2 = rng(55);
  for (let i = 0; i < 26; i++) ell(c, r2() * 600, 376 + r2() * 62, 16 + r2() * 18, 5, "rgba(255,220,180,.07)");
  // stalls
  const stall = (x, roofCol, goods) => {
    c.fillStyle = "#6b4429"; c.fillRect(x, 268, 168, 92);
    c.fillStyle = "#7d5233"; c.fillRect(x, 268, 168, 14);
    line(c, x + 8, 360, x + 8, 218, "#54371f", 7);
    line(c, x + 160, 360, x + 160, 218, "#54371f", 7);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? "#fff3da" : roofCol;
      poly(c, [[x - 12 + i * 32, 222], [x + 20 + i * 32, 222], [x + 12 + i * 32, 192], [x - 20 + i * 32, 192]], c.fillStyle);
    }
    goods(x);
  };
  stall(28, "#d64545", (x) => {                                          // fruit stall
    const crate = (cx, cy, fruit) => {
      rr(c, cx, cy, 66, 30, 3); c.fillStyle = "#a87948"; c.fill();
      c.strokeStyle = "#6b4429"; c.lineWidth = 2.2; c.stroke();
      for (let i = 0; i < 4; i++) circ(c, cx + 11 + i * 15, cy - 4, 8.4, fruit);
      for (let i = 0; i < 3; i++) circ(c, cx + 18 + i * 15, cy - 15, 8.4, fruit);
    };
    crate(x + 12, 300, "#ff8a3d");
    crate(x + 90, 300, v ? "#7ee08a" : "#ff5d5d");                       // DIFF: apples turn green
    crate(x + 50, 332, "#ffd23e");
  });
  stall(404, "#2c9db8", (x) => {                                         // lantern stall
    for (let i = 0; i < 4; i++) {
      const lx = x + 26 + i * 40, ly = 252 + (i % 2) * 8;
      line(c, lx, 228, lx, ly - 16, "rgba(255,240,210,.6)", 2);
      const lanternCol = v && i === 1 ? "#ffe97a" : ["#ffb84d", "#ff6b8a", "#3fd0c9", "#c792ff"][i]; // DIFF
      ell(c, lx, ly, 15, 18, lanternCol);
      ell(c, lx, ly, 7, 17, "rgba(255,255,255,.35)");
    }
    for (let i = 0; i < 3; i++) { rr(c, x + 18 + i * 52, 318, 42, 34, 4); c.fillStyle = ["#8a5a3b", "#6b7d4f", "#7a4a6b"][i]; c.fill(); }
    c.fillStyle = "#ffe3ae"; c.font = "800 17px Georgia, serif"; c.textAlign = "center";
    c.fillText("灯笼", x + 84, 342);
  });
  // center banner stall sign
  rr(c, 232, 238, 136, 122, 10); c.fillStyle = "#54371f"; c.fill();
  rr(c, 242, 248, 116, 76, 8); c.fillStyle = "#f7ead0"; c.fill();
  c.fillStyle = "#b03a3a"; c.font = "900 34px Georgia, serif"; c.textAlign = "center";
  c.fillText(v ? "茶" : "麺", 300, 292);                                  // DIFF: sign character changes
  c.fillStyle = "#5d3a2a"; c.font = "700 14px Georgia, serif";
  c.fillText("HOT · FRESH", 300, 314);
  // steam bowls counter
  c.fillStyle = "#6b4429"; c.fillRect(226, 330, 148, 30);
  for (let i = 0; i < 3; i++) {
    const bx = 256 + i * 44;
    poly(c, [[bx - 17, 330], [bx + 17, 330], [bx + 11, 344], [bx - 11, 344]], "#f6f1e6");
    ell(c, bx, 330, 17, 5, "#e8a87c");
    c.beginPath();
    c.moveTo(bx - 5, 320);
    c.quadraticCurveTo(bx - 11, 308, bx - 4, 298 + Math.sin(t * 3 + i) * 2);
    c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 3; c.lineCap = "round"; c.stroke();
  }
  // lantern strings overhead (sway in sync)
  const string = (y0, sag, n, seed, skipIdx = -1, flipIdx = -1) => {
    const cols = ["#ffb84d", "#ff6b8a", "#3fd0c9", "#ffe97a", "#c792ff"];
    c.beginPath(); c.moveTo(-6, y0);
    c.quadraticCurveTo(300, y0 + sag * 2, 606, y0);
    c.strokeStyle = "rgba(20,16,40,.8)"; c.lineWidth = 2.6; c.stroke();
    for (let i = 0; i < n; i++) {
      if (i === skipIdx) continue;
      const p = (i + 0.5) / n;
      const x = -6 + p * 612;
      const y = y0 + sag * 2 * 2 * p * (1 - p) + 16;
      const sway = Math.sin(t * 1.6 + seed + i) * 3;
      line(c, x, y - 16, x + sway, y - 4, "rgba(20,16,40,.8)", 2);
      const col = i === flipIdx ? "#3fd0c9" : cols[(i + seed) % cols.length];
      circ(c, x + sway, y + 8, 21, "rgba(255,210,130,.22)");
      ell(c, x + sway, y + 8, 13.5, 16.5, col);
      ell(c, x + sway, y + 8, 6, 15.5, "rgba(255,255,255,.4)");
      c.fillStyle = "#8a4b2a"; c.fillRect(x + sway - 6, y - 10, 12, 5); c.fillRect(x + sway - 6, y + 23, 12, 5);
      line(c, x + sway, y + 28, x + sway, y + 38, "#d64545", 2.6);
    }
  };
  string(96, 34, 9, 0, v ? 6 : -1, -1);                                  // DIFF: a lantern is missing
  string(150, 26, 11, 2, -1, v ? 3 : -1);                                // DIFF: one lantern changes colour
  // cat + crates foreground
  cat(c, 150, 414, 0.95, "#3a3f5e", false);
  circ(c, 128, 400, 2.2, "#ffe97a"); circ(c, 138, 400, 2.2, "#ffe97a");
  rr(c, 452, 398, 52, 38, 4); c.fillStyle = "#a87948"; c.fill();
  c.strokeStyle = "#6b4429"; c.lineWidth = 2.4; c.stroke();
  line(c, 452, 398, 504, 436, "#6b4429", 2.4); line(c, 504, 398, 452, 436, "#6b4429", 2.4);
  // paper umbrella leaning
  c.save(); c.translate(356, 436); c.rotate(0.32);
  line(c, 0, 0, 0, -86, "#8a6238", 4);
  poly(c, [[-52, -78], [52, -78], [0, -112]], "#d64545");
  poly(c, [[-52, -78], [0, -78], [0, -112]], "#e85d5d");
  c.restore();
  void r;
}

/* ---------------- Level 5 · Mountain Observatory ---------------- */

function paintObservatory(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, 450, [[0, "#0d1440"], [0.6, "#1d2a63"], [1, "#2c3a75"]]);
  c.fillRect(0, 0, 600, 450);
  const r = rng(123);
  for (let i = 0; i < 130; i++) {
    const sx = r() * 600, sy = r() * 300;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i * 2.3));
    circ(c, sx, sy, r() * 1.6 + 0.5, `rgba(240,246,255,${tw.toFixed(2)})`);
  }
  // aurora ribbons
  const ribbon = (yBase, col, ph) => {
    c.beginPath(); c.moveTo(-10, yBase);
    for (let x = 0; x <= 610; x += 30) c.lineTo(x, yBase + Math.sin(x / 90 + t * 0.5 + ph) * 16);
    for (let x = 610; x >= -10; x -= 30) c.lineTo(x, yBase + 44 + Math.sin(x / 90 + t * 0.5 + ph) * 16);
    c.closePath(); c.fillStyle = col; c.fill();
  };
  ribbon(46, "rgba(80,255,190,.20)", 0);
  ribbon(84, v ? "rgba(255,120,200,.20)" : "rgba(90,200,255,.16)", 2);   // DIFF: aurora turns pink
  // constellation (dipper) top-left
  const dipper = [[52, 66], [92, 52], [130, 60], [164, 84], [196, 78], [228, 96], [262, 88]];
  c.strokeStyle = "rgba(190,220,255,.55)"; c.lineWidth = 1.8;
  c.beginPath(); dipper.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  for (const [x, y] of dipper) { circ(c, x, y, 7, "rgba(200,225,255,.3)"); circ(c, x, y, 3.2, "#eaf4ff"); }
  if (v) { circ(c, 300, 66, 8, "rgba(200,225,255,.35)"); star4(c, 300, 66, 9, "#eaf4ff"); } // DIFF extra star
  // moon + shooting star (sync)
  circ(c, 528, 66, 27, "#f2ecd8");
  circ(c, 518, 58, 6, "rgba(185,175,150,.55)"); circ(c, 538, 78, 4.6, "rgba(185,175,150,.5)");
  circ(c, 534, 52, 3.6, "rgba(185,175,150,.45)");
  const shoot = (t % 7) / 7;
  if (shoot < 0.16) {
    const sx = 430 - shoot * 900, sy = 40 + shoot * 420;
    line(c, sx, sy, sx + 52, sy - 24, "rgba(255,255,255,.85)", 2.6);
    circ(c, sx, sy, 3, "#fff");
  }
  // far peaks
  poly(c, [[0, 330], [110, 208], [210, 300], [320, 190], [430, 298], [520, 224], [600, 300], [600, 450], [0, 450]], "#33477e");
  poly(c, [[110, 208], [84, 244], [104, 238], [118, 254], [134, 236]], "#eaf2ff");
  poly(c, [[320, 190], [292, 230], [314, 222], [330, 240], [348, 220]], "#eaf2ff");
  poly(c, [[520, 224], [498, 254], [516, 248], [530, 262], [542, 246]], "#dfeaff");
  // snowy hill
  poly(c, [[0, 450], [0, 368], [180, 332], [400, 344], [600, 372], [600, 450]], "#dfe9f7");
  poly(c, [[0, 450], [0, 404], [220, 378], [460, 390], [600, 408], [600, 450]], "#cddcf2");
  // observatory dome (center-right)
  c.fillStyle = "#8a93ad"; c.fillRect(348, 300, 132, 74);
  c.fillStyle = "#767f9c"; c.fillRect(348, 300, 132, 12);
  c.beginPath(); c.arc(414, 302, 68, Math.PI, Math.PI * 2); c.closePath();
  c.fillStyle = grad(c, 346, 234, 482, 302, [[0, "#c3cbdf"], [1, "#8a93ad"]]); c.fill();
  c.strokeStyle = "rgba(50,60,90,.5)"; c.lineWidth = 2.4; c.stroke();
  // dome slit + telescope
  c.save(); c.translate(414, 302); c.rotate(v ? -0.86 : -0.52);           // DIFF: telescope aims higher
  rr(c, -13, -96, 26, 96, 8); c.fillStyle = "#2c3550"; c.fill();
  rr(c, -9, -118, 18, 62, 7); c.fillStyle = "#d8b25c"; c.fill();
  c.fillStyle = "#8a6a2a"; c.fillRect(-9, -118, 18, 9);
  circ(c, 0, -112, 6, "#bfe3f2");
  c.restore();
  windowPane(c, 366, 322, 20, 24, true);
  windowPane(c, 442, 322, 20, 24, !v);                                   // DIFF: window goes dark
  rr(c, 402, 330, 26, 44, 9); c.fillStyle = "#4a3a5e"; c.fill();
  circ(c, 422, 354, 3.4, "#ffd23e");
  // cabin (left)
  c.fillStyle = "#6b4a33"; c.fillRect(66, 316, 116, 66);
  for (let i = 0; i < 4; i++) line(c, 66, 332 + i * 15, 182, 332 + i * 15, "rgba(40,24,12,.5)", 3);
  poly(c, [[54, 318], [194, 318], [160, 282], [88, 282]], "#4a3628");
  poly(c, [[54, 318], [194, 318], [178, 300], [70, 300]], "#eaf2ff");
  c.fillStyle = "#7a7f8c"; c.fillRect(152, 262, 16, 30);
  for (let i = 0; i < 3; i++) {
    const puff = (t * 0.35 + i / 3) % 1;
    circ(c, 160 + puff * 16, 256 - puff * 34, 6 + puff * 8, `rgba(230,238,250,${(0.55 * (1 - puff)).toFixed(2)})`);
  }
  windowPane(c, 84, 332, 26, 28, true);
  windowPane(c, 140, 332, 26, 28, true);
  rr(c, 112, 338, 22, 44, 4); c.fillStyle = "#3d2c1e"; c.fill();
  // flag on cabin roof
  line(c, 124, 284, 124, 244, "#8a8f9a", 3.4);
  const wave = Math.sin(t * 5) * 3;
  poly(c, [[124, 244], [152, 250 + wave], [124, 258]], v ? "#3fd0c9" : "#ff6b8a"); // DIFF flag colour
  // pines
  pine(c, 36, 402, 1.15); pine(c, 226, 396, 0.95); pine(c, 268, 410, 1.25);
  if (!v) pine(c, 512, 404, 1.1);                                        // DIFF: a pine is missing
  pine(c, 562, 416, 1.3); pine(c, 318, 420, 0.8);
  // owl on a branch
  line(c, 226, 348, 262, 340, "#5a3d26", 5);
  if (!v) {
    ell(c, 244, 330, 13, 16, "#8a6a4a");
    ell(c, 244, 336, 8.6, 10, "#e8d9bd");
    circ(c, 239, 322, 4.6, "#fff"); circ(c, 249, 322, 4.6, "#fff");
    circ(c, 239, 322, 2.3, "#22263a"); circ(c, 249, 322, 2.3, "#22263a");
    poly(c, [[241, 328], [247, 328], [244, 332]], "#ffb84d");
    poly(c, [[233, 316], [236, 306], [240, 314]], "#8a6a4a");
    poly(c, [[255, 316], [252, 306], [248, 314]], "#8a6a4a");
  }                                                                      // DIFF: owl gone
  // snowman
  circ(c, 300, 424, 19, "#f4f8ff"); circ(c, 300, 396, 13.4, "#f4f8ff");
  circ(c, 295, 393, 2, "#22263a"); circ(c, 305, 393, 2, "#22263a");
  poly(c, [[300, 397], [314, 400], [300, 402]], "#ff8a3d");
  c.fillStyle = v ? "#3d7bd6" : "#d64545"; c.fillRect(288, 404, 24, 7);  // DIFF scarf colour
  line(c, 284, 420, 262, 404, "#5a3d26", 3.6); line(c, 316, 420, 338, 402, "#5a3d26", 3.6);
  circ(c, 300, 420, 2.6, "#22263a"); circ(c, 300, 430, 2.6, "#22263a");
  // footprints + lantern path
  for (let i = 0; i < 5; i++) ell(c, 196 + i * 26, 428 - (i % 2) * 7, 7, 3.6, "rgba(140,165,205,.55)", 0.3);
  lampPost(c, 206, 410, 0.78, "rgba(255,220,150,.3)");
}

/* ---------------- Level 6 · Clockwork Library ---------------- */

function paintLibrary(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, 450, [[0, "#3d2c4a"], [1, "#2a1e38"]]);
  c.fillRect(0, 0, 600, 450);
  // arched window with night sky (center)
  rr(c, 238, 36, 124, 190, 58); c.fillStyle = "#1d2a63"; c.fill();
  c.strokeStyle = "#8a6a3f"; c.lineWidth = 7; c.stroke();
  const r = rng(77);
  c.save(); rr(c, 238, 36, 124, 190, 58); c.clip();
  for (let i = 0; i < 36; i++) circ(c, 244 + r() * 112, 44 + r() * 172, r() * 1.5 + 0.6, "rgba(240,246,255,.9)");
  circ(c, 326, 78, 17, "#f2ecd8"); circ(c, 318, 72, 14, "#1d2a63");
  c.restore();
  line(c, 300, 40, 300, 222, "#8a6a3f", 5);
  line(c, 242, 132, 358, 132, "#8a6a3f", 5);
  // bookshelves left + right
  const shelfUnit = (x, seed, flipBook) => {
    rr(c, x, 44, 196, 330, 8); c.fillStyle = "#54371f"; c.fill();
    const cols = ["#b03a3a", "#2c7d8f", "#d99a4e", "#5d7a3a", "#7a4a8f", "#3d5a99", "#c96a3d", "#8a5a6b"];
    const rrng = rng(seed);
    for (let row = 0; row < 4; row++) {
      const sy = 62 + row * 80;
      let bx = x + 12;
      while (bx < x + 172) {
        const bw = 13 + rrng() * 12, bh = 46 + rrng() * 16;
        let col = cols[Math.floor(rrng() * cols.length)];
        const isFlip = flipBook && row === 1 && bx > x + 96 && bx < x + 122;
        if (isFlip && v) col = "#3fd0c9";                                // DIFF: one spine turns teal
        c.save();
        if (flipBook && row === 3 && bx > x + 60 && bx < x + 84) {
          c.translate(bx + bw / 2, sy + 62); c.rotate(v ? 0.22 : -0.22); // DIFF: book leans the other way
          c.translate(-bw / 2, -bh);
          rr(c, 0, 0, bw, bh, 2); c.fillStyle = col; c.fill();
          c.fillStyle = "rgba(255,240,210,.75)"; c.fillRect(2, 7, bw - 4, 3);
        } else {
          rr(c, bx, sy + 62 - bh, bw, bh, 2); c.fillStyle = col; c.fill();
          c.fillStyle = "rgba(255,240,210,.75)"; c.fillRect(bx + 2, sy + 69 - bh, bw - 4, 3);
          c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(bx + bw - 3, sy + 62 - bh, 3, bh);
        }
        c.restore();
        bx += bw + 2.4;
      }
      c.fillStyle = "#6b4429"; c.fillRect(x + 6, sy + 62, 184, 9);
    }
  };
  shelfUnit(18, 11, true);
  shelfUnit(386, 23, false);
  // clock above window? — grand clock center below window
  circ(c, 300, 268, 40, "#6b4429");
  circ(c, 300, 268, 34, "#f7ead0");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, 300 + Math.cos(a) * 28, 268 + Math.sin(a) * 28, 300 + Math.cos(a) * 32, 268 + Math.sin(a) * 32, "#5d3a2a", i % 3 ? 2 : 3.4);
  }
  const hourA = (v ? 8.6 : 10.1) / 12 * Math.PI * 2 - Math.PI / 2;       // DIFF: clock tells another time
  const minA = (v ? 0.72 : 0.18) * Math.PI * 2 - Math.PI / 2;
  line(c, 300, 268, 300 + Math.cos(hourA) * 17, 268 + Math.sin(hourA) * 17, "#33304d", 5);
  line(c, 300, 268, 300 + Math.cos(minA) * 26, 268 + Math.sin(minA) * 26, "#33304d", 3.6);
  circ(c, 300, 268, 4.4, "#b03a3a");
  // gears flanking the clock (turn in sync)
  const gear = (x, y, rad, teeth, col, ph) => {
    c.save(); c.translate(x, y); c.rotate(t * 0.35 + ph);
    c.fillStyle = col;
    for (let i = 0; i < teeth; i++) {
      c.save(); c.rotate((i / teeth) * Math.PI * 2);
      c.fillRect(-rad * 0.16, -rad * 1.22, rad * 0.32, rad * 0.34);
      c.restore();
    }
    circ(c, 0, 0, rad, col);
    circ(c, 0, 0, rad * 0.42, "#2a1e38");
    circ(c, 0, 0, rad * 0.18, col);
    c.restore();
  };
  gear(226, 268, 21, 9, "#d8b25c", 0);
  if (!v) gear(374, 268, 21, 9, "#c98d4b", 1.2);                         // DIFF: a gear is missing
  gear(252, 316, 13, 8, "#a87948", 2.4);
  gear(348, 316, 13, 8, "#d8b25c", 0.7);
  // rolling ladder (left)
  c.save(); c.translate(196, 396); c.rotate(0.1);
  line(c, -16, 0, -16, -252, "#8a6238", 6); line(c, 16, 0, 16, -252, "#8a6238", 6);
  for (let i = 0; i < 7; i++) {
    if (v && i === 3) continue;                                          // DIFF: a rung is missing
    line(c, -16, -28 - i * 34, 16, -28 - i * 34, "#a87948", 5);
  }
  circ(c, -16, 6, 8, "#54371f"); circ(c, 16, 6, 8, "#54371f");
  c.restore();
  // floor + rug
  c.fillStyle = "#4a3320"; c.fillRect(0, 396, 600, 54);
  for (let i = 0; i < 10; i++) line(c, i * 64, 396, i * 64 - 18, 450, "rgba(0,0,0,.3)", 3);
  ell(c, 300, 428, 170, 21, "#7a2f42");
  ell(c, 300, 428, 140, 15.5, "#8f3a50");
  ell(c, 300, 428, 104, 10.5, "#a84a63");
  // armchair + reading lamp (right of center)
  rr(c, 408, 330, 76, 66, 16); c.fillStyle = "#5d7a5a"; c.fill();
  rr(c, 398, 356, 24, 44, 11); c.fillStyle = "#4c6a4a"; c.fill();
  rr(c, 470, 356, 24, 44, 11); c.fillStyle = "#4c6a4a"; c.fill();
  rr(c, 420, 366, 52, 26, 9); c.fillStyle = "#6d8a68"; c.fill();
  rr(c, 428, 338, 36, 30, 8); c.fillStyle = "#d99a4e"; c.fill();
  line(c, 516, 404, 516, 318, "#8a6a3f", 5);
  ell(c, 516, 408, 20, 6, "#6b4429");
  circ(c, 516, 306, 34, "rgba(255,220,150,.26)");
  poly(c, [[492, 322], [540, 322], [528, 288], [504, 288]], v ? "#3d7bd6" : "#e8a87c"); // DIFF shade colour
  // globe (left of center)
  line(c, 118, 404, 118, 372, "#6b4429", 6);
  ell(c, 118, 408, 26, 7, "#54371f");
  c.save(); c.translate(118, 332); c.rotate(-0.32);
  circ(c, 0, 0, 36, "#7fb2e0");
  c.beginPath(); c.arc(0, 0, 36, 0, Math.PI * 2); c.clip();
  ell(c, -14, -12, 17, 11, "#5da463", 0.4);
  ell(c, 16, 8, 14, 17, "#6db373", -0.3);
  ell(c, -4, 24, 11, 7, "#5da463", 0.2);
  if (v) ell(c, 22, -24, 13, 9, "#5da463", 0.5);                         // DIFF: a new continent
  c.restore();
  c.beginPath(); c.arc(118, 332, 40, Math.PI * 0.9, Math.PI * 1.9);
  c.strokeStyle = "#d8b25c"; c.lineWidth = 4; c.stroke();
  // desk with candle + open book (center)
  c.fillStyle = "#54371f"; c.fillRect(238, 384, 124, 12);
  c.fillRect(248, 396, 12, 34); c.fillRect(340, 396, 12, 34);
  poly(c, [[262, 384], [300, 376], [300, 362], [262, 370]], "#f7ead0");
  poly(c, [[338, 384], [300, 376], [300, 362], [338, 370]], "#fff6e0");
  c.strokeStyle = "rgba(90,70,40,.6)"; c.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    line(c, 268, 372 + i * 4, 294, 366 + i * 4, "rgba(90,70,40,.55)", 1.8);
    line(c, 306, 366 + i * 4, 332, 372 + i * 4, "rgba(90,70,40,.55)", 1.8);
  }
  // candle
  c.fillStyle = "#f2e4c8"; c.fillRect(346, 356, 11, 28);
  ell(c, 351.5, 386, 13, 4, "#8a6a3f");
  if (!v) {
    const flick = Math.sin(t * 11) * 1.6;
    ell(c, 351.5 + flick * 0.4, 346, 5.4, 10, "#ffb84d");
    ell(c, 351.5 + flick * 0.4, 349, 2.8, 6, "#fff3cf");
    circ(c, 351.5, 348, 20, "rgba(255,200,110,.3)");
  }                                                                      // DIFF: candle blown out
  // cat asleep on rug
  if (!v) cat(c, 196, 424, 0.9, "#4a4a6b", false);                       // DIFF: cat has wandered off
  // teapot on side table
  ell(c, 96, 430, 30, 6, "#54371f");
  line(c, 96, 430, 96, 398, "#54371f", 6);
  ell(c, 96, 388, 19, 14, "#2c7d8f");
  poly(c, [[112, 384], [128, 376], [114, 394]], "#2c7d8f");
  c.beginPath(); c.arc(78, 388, 9, Math.PI * 0.5, Math.PI * 1.5);
  c.strokeStyle = "#2c7d8f"; c.lineWidth = 4.4; c.stroke();
  circ(c, 96, 372, 4.4, "#d8b25c");
}

/* ---------------- level table ---------------- */

export const LEVELS = [
  {
    id: "harbor", name: "Harbor Dawn", sub: "Sailboats, gulls and one sleepy lighthouse",
    time: 150, paint: paintHarbor,
    diffs: [
      { x: 218, y: 252, r: 38, label: "the sail stripe changed colour" },
      { x: 522, y: 186, r: 30, label: "the lighthouse window went dark" },
      { x: 438, y: 74, r: 34, label: "an extra gull joined the sky" },
      { x: 330, y: 340, r: 34, label: "the buoy band changed colour" },
      { x: 104, y: 390, r: 36, label: "a dock barrel vanished" },
    ],
  },
  {
    id: "bakery", name: "Bakery Window", sub: "Cakes, jam jars and a cat with a bow",
    time: 170, paint: paintBakery,
    diffs: [
      { x: 142, y: 240, r: 34, label: "the cake lost its cherry" },
      { x: 186, y: 338, r: 32, label: "the jam turned purple" },
      { x: 146, y: 414, r: 36, label: "the pie price changed" },
      { x: 330, y: 396, r: 40, label: "the cat lost its bow" },
      { x: 472, y: 392, r: 38, label: "the pot flowers turned blue" },
      { x: 398, y: 114, r: 38, label: "an awning stripe lost its red" },
    ],
  },
  {
    id: "garden", name: "Greenhouse Garden", sub: "Butterflies, a fountain and one shy snail",
    time: 190, paint: paintGarden,
    diffs: [
      { x: 210, y: 168, r: 42, label: "the butterfly changed colour" },
      { x: 262, y: 408, r: 34, label: "a flower went missing" },
      { x: 96, y: 404, r: 40, label: "the watering can turned red" },
      { x: 502, y: 282, r: 34, label: "a pot gained a stripe" },
      { x: 540, y: 316, r: 44, label: "the big plant shrank" },
      { x: 128, y: 330, r: 36, label: "the fountain bird flew away" },
      { x: 512, y: 418, r: 38, label: "a snail appeared" },
    ],
  },
  {
    id: "market", name: "Night Market", sub: "Lantern strings over sizzling stalls",
    time: 200, paint: paintMarket,
    diffs: [
      { x: 84, y: 66, r: 42, label: "the crescent moon flipped" },
      { x: 392, y: 66, r: 34, label: "a bright star appeared" },
      { x: 452, y: 140, r: 38, label: "a lantern is missing" },
      { x: 176, y: 192, r: 38, label: "a lantern changed colour" },
      { x: 300, y: 282, r: 44, label: "the stall sign changed" },
      { x: 150, y: 292, r: 42, label: "the apples turned green" },
      { x: 470, y: 260, r: 38, label: "a stall lantern changed colour" },
    ],
  },
  {
    id: "observatory", name: "Mountain Observatory", sub: "Aurora, a telescope and a snowman",
    time: 220, paint: paintObservatory,
    diffs: [
      { x: 300, y: 66, r: 34, label: "a constellation star appeared" },
      { x: 430, y: 112, r: 46, label: "the aurora turned pink" },
      { x: 386, y: 214, r: 42, label: "the telescope aims higher" },
      { x: 452, y: 334, r: 32, label: "an observatory window went dark" },
      { x: 138, y: 250, r: 36, label: "the cabin flag changed colour" },
      { x: 512, y: 368, r: 42, label: "a pine tree is missing" },
      { x: 244, y: 326, r: 36, label: "the owl has flown off" },
      { x: 300, y: 406, r: 38, label: "the snowman's scarf changed colour" },
    ],
  },
  {
    id: "library", name: "Clockwork Library", sub: "Gears, globes and a candlelit clock",
    time: 240, paint: paintLibrary,
    diffs: [
      { x: 126, y: 170, r: 42, label: "a book spine turned teal" },
      { x: 90, y: 330, r: 42, label: "a book leans the other way" },
      { x: 300, y: 268, r: 44, label: "the clock tells another time" },
      { x: 374, y: 268, r: 36, label: "a brass gear is missing" },
      { x: 196, y: 272, r: 40, label: "a ladder rung is missing" },
      { x: 516, y: 306, r: 40, label: "the lamp shade turned blue" },
      { x: 132, y: 312, r: 40, label: "the globe grew a continent" },
      { x: 351, y: 362, r: 34, label: "the candle was blown out" },
      { x: 196, y: 418, r: 42, label: "the library cat wandered off" },
    ],
  },
];
