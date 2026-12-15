// Twin Lanterns — game state, input, scoring and the render loop.
// Two canvases show the same scene; variant 1 carries the differences.
// Markers, particles and the magnifier are drawn over both panels so a find
// celebrates in stereo.

import { LEVELS, PANEL_W, PANEL_H } from "./scenes.js";
import { sfx } from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvasA = $("panel-a"), canvasB = $("panel-b");
const ctxA = canvasA.getContext("2d"), ctxB = canvasB.getContext("2d");
const offA = document.createElement("canvas"), offB = document.createElement("canvas");
offA.width = offB.width = PANEL_W; offA.height = offB.height = PANEL_H;
const offCtxA = offA.getContext("2d"), offCtxB = offB.getContext("2d");

const DIFFICULTIES = {
  relaxed: { label: "Relaxed", blurb: "more time · 5 hints · 6 hearts", timeMul: 1.35, hints: 5, hearts: 6, penalty: 4, hit: 1.18, scoreMul: 1 },
  classic: { label: "Classic", blurb: "the intended hunt · 3 hints", timeMul: 1, hints: 3, hearts: 5, penalty: 7, hit: 1, scoreMul: 1.5 },
  expert: { label: "Expert", blurb: "short clock · 2 hints · 3 hearts", timeMul: 0.74, hints: 2, hearts: 3, penalty: 12, hit: 0.84, scoreMul: 2.5 },
};

/* ---------------- saved progress ---------------- */

const SAVE_KEY = "twin-lanterns-v1";
let save = { unlocked: 0, stars: {}, best: {}, difficulty: "classic" };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...save, ...JSON.parse(raw) };
} catch { /* private mode: play without saving */ }
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

/* ---------------- state ---------------- */

const S = {
  screen: "menu",           // menu | playing | paused | won | lost | inspect
  levelIdx: 0,
  difficulty: DIFFICULTIES[save.difficulty] ? save.difficulty : "classic",
  found: new Set(),
  foundAt: new Map(),
  score: 0, combo: 0, bestCombo: 0, mistakes: 0, hintsUsed: 0,
  hearts: 5, maxHearts: 5, hintsLeft: 3,
  timeLeft: 0, timeTotal: 1, lastFindAt: 0, elapsed: 0,
  hintIdx: -1, hintUntil: 0,
  particles: [], floaters: [], wrongMarks: [],
  lensOn: false,
  mouse: { panel: -1, x: 0, y: 0, inside: false },
  cursor: { panel: 0, x: 300, y: 225, visible: false },
  lastTickSecond: -1,
  startedAt: 0,
};
const level = () => LEVELS[S.levelIdx];
const diffCfg = () => DIFFICULTIES[S.difficulty];
const remain = () => level().diffs.length - S.found.size;

function setStatus(text, cls = "") {
  const el = $("status");
  el.textContent = text;
  el.className = cls;
}
function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function updateHud() {
  const lv = level();
  $("hud-level").textContent = `Level ${S.levelIdx + 1} · ${lv.name}`;
  $("hud-found").textContent = `${S.found.size} / ${lv.diffs.length} found · ${remain()} remain`;
  $("hud-score").textContent = `Score ${S.score.toLocaleString()}`;
  const comboEl = $("hud-combo");
  comboEl.textContent = S.combo > 1 ? `Combo ×${S.combo} 🔥` : "Combo ×1";
  comboEl.classList.toggle("hot", S.combo >= 3);
  $("hud-hearts").textContent = "♥".repeat(Math.max(0, S.hearts)) + "♡".repeat(Math.max(0, S.maxHearts - S.hearts));
  $("hint-count").textContent = S.hintsLeft;
  $("btn-hint").disabled = S.screen !== "playing" || S.hintsLeft <= 0;
  $("timer-text").textContent = fmtTime(S.timeLeft);
  $("timer-bar").style.width = `${Math.max(0, Math.min(100, (S.timeLeft / S.timeTotal) * 100))}%`;
  $("timer-wrap").classList.toggle("low", S.screen === "playing" && S.timeLeft <= 20);
  const dots = $("progress-dots");
  if (dots.childElementCount !== lv.diffs.length) {
    dots.innerHTML = lv.diffs.map(() => "<i></i>").join("");
  }
  [...dots.children].forEach((d, i) => d.classList.toggle("found", S.found.has(i)));
}

/* ---------------- overlays ---------------- */

const overlay = $("overlay"), card = $("overlay-card");
function showOverlay(html) { card.innerHTML = html; overlay.classList.add("show"); }
function hideOverlay() { overlay.classList.remove("show"); }

function starsHtml(n, big = false) {
  let out = "";
  for (let i = 0; i < 3; i++) out += i < n ? "★" : '<span class="off">★</span>';
  return big ? `<div class="stars-big">${out}</div>` : `<span class="stars">${out}</span>`;
}

function showMenu() {
  S.screen = "menu";
  const cards = LEVELS.map((lv, i) => {
    const locked = i > save.unlocked;
    const stars = save.stars[lv.id] || 0;
    const best = save.best[lv.id];
    return `<button class="level-card ${locked ? "locked" : ""}" data-level="${i}" ${locked ? "disabled" : ""}>
      <canvas width="300" height="225" data-thumb="${i}"></canvas>
      <div class="meta">
        <div class="name">${i + 1}. ${lv.name}${locked ? '<span class="lock">🔒</span>' : ""}</div>
        <div class="sub">${lv.sub}<br>${lv.diffs.length} differences · ${fmtTime(lv.time * diffCfg().timeMul)}${best ? ` · best ${best.toLocaleString()}` : ""}</div>
        ${starsHtml(stars)}
      </div>
    </button>`;
  }).join("");
  const diffBtns = Object.entries(DIFFICULTIES).map(([key, d]) =>
    `<button class="diff-btn ${S.difficulty === key ? "sel" : ""}" data-diff="${key}">${d.label}<small>${d.blurb}</small></button>`).join("");
  showOverlay(`
    <h2>🏮 Twin Lanterns 🏮</h2>
    <p class="lede">Two pictures, lit by twin lanterns — but the twin has been <b>quietly altered</b>.
    Find every difference before the light runs out. Chain finds for combo points,
    spend hints wisely, and mind your hearts: a wrong tap costs time.</p>
    <h3>Difficulty</h3>
    <div class="diff-row">${diffBtns}</div>
    <h3>Choose a scene</h3>
    <div class="level-grid">${cards}</div>
    <div class="howto">
      <div><b>👆 Mark it</b>Click either picture where they disagree. Both panels ring the find.</div>
      <div><b>🔥 Combo</b>Finds in a row multiply your score. A mistake breaks the chain and costs a heart.</div>
      <div><b>🔍 Lens &amp; hints</b>Press L for a magnifier, H for a hint ring (it costs points).</div>
    </div>`);
  // paint thumbnails
  card.querySelectorAll("canvas[data-thumb]").forEach((cv) => {
    const i = Number(cv.dataset.thumb);
    const c = cv.getContext("2d");
    c.save(); c.scale(0.5, 0.5);
    LEVELS[i].paint(c, 0, 2.4);
    c.restore();
    if (i > save.unlocked) { c.fillStyle = "rgba(20,14,40,.45)"; c.fillRect(0, 0, 300, 225); }
  });
  card.querySelectorAll("[data-level]").forEach((btn) =>
    btn.addEventListener("click", () => { sfx.unlock(); sfx.click(); startLevel(Number(btn.dataset.level)); }));
  card.querySelectorAll("[data-diff]").forEach((btn) =>
    btn.addEventListener("click", () => {
      S.difficulty = btn.dataset.diff;
      save.difficulty = S.difficulty; persist(); sfx.click(); showMenu();
    }));
  updateHud();
}

function showPause() {
  if (S.screen !== "playing") return;
  S.screen = "paused";
  showOverlay(`
    <h2>Paused</h2>
    <p class="lede">${level().name} — ${S.found.size} of ${level().diffs.length} found, ${fmtTime(S.timeLeft)} of lantern light left.</p>
    <div class="row">
      <button class="primary big" id="ov-resume">▶ Keep hunting</button>
      <button class="big" id="ov-restart">↻ Restart level</button>
      <button class="big" id="ov-map">☰ Level map</button>
    </div>`);
  $("ov-resume").onclick = () => { S.screen = "playing"; hideOverlay(); sfx.click(); updateHud(); };
  $("ov-restart").onclick = () => startLevel(S.levelIdx);
  $("ov-map").onclick = () => showMenu();
  updateHud();
}

function finishLevel(won, reason) {
  const lv = level();
  S.screen = won ? "won" : "lost";
  let timeBonus = 0, stars = 0;
  if (won) {
    timeBonus = Math.ceil(S.timeLeft) * 10;
    S.score += timeBonus;
    const timeFrac = S.timeLeft / S.timeTotal;
    stars = 1 + (S.hearts >= S.maxHearts - 1 && S.mistakes <= 1 ? 1 : 0) + (timeFrac > 0.28 && S.hintsUsed === 0 ? 1 : 0);
    if (S.mistakes === 0 && timeFrac > 0.15) stars = Math.max(stars, 2);
    save.stars[lv.id] = Math.max(save.stars[lv.id] || 0, stars);
    save.best[lv.id] = Math.max(save.best[lv.id] || 0, S.score);
    if (S.levelIdx === save.unlocked && S.levelIdx < LEVELS.length - 1) save.unlocked++;
    persist();
    sfx.win();
  } else {
    sfx.lose();
  }
  const isLast = S.levelIdx >= LEVELS.length - 1;
  showOverlay(won ? `
    <h2>${isLast ? "🏆 Master of Twins!" : "✨ Scene Solved!"}</h2>
    ${starsHtml(stars, true)}
    <p class="lede">Every difference in <b>${lv.name}</b> found with ${fmtTime(S.timeLeft)} to spare.</p>
    <div class="score-lines">
      Finds &amp; combos <b>${(S.score - timeBonus).toLocaleString()}</b><br>
      Time bonus <b>+${timeBonus.toLocaleString()}</b><br>
      Best combo <b>×${Math.max(1, S.bestCombo)}</b><br>
      Mistakes · hints <b>${S.mistakes} · ${S.hintsUsed}</b><br>
      Final score <b>${S.score.toLocaleString()}</b>
    </div>
    <div class="row">
      ${isLast ? "" : '<button class="primary big" id="ov-next">Next scene ▶</button>'}
      <button class="big" id="ov-replay">↻ Replay</button>
      <button class="big" id="ov-map">☰ Level map</button>
    </div>` : `
    <h2>🌑 The Lanterns Dim…</h2>
    <p class="lede">${reason} You found <b>${S.found.size} of ${lv.diffs.length}</b> differences in ${lv.name}.
    The ones that hid are ringed in dashed gold — study them, then hunt again.</p>
    <div class="score-lines">
      Score <b>${S.score.toLocaleString()}</b><br>
      Best combo <b>×${Math.max(1, S.bestCombo)}</b><br>
      Still hiding <b>${remain()}</b>
    </div>
    <div class="row">
      <button class="primary big" id="ov-retry">↻ Try again</button>
      <button class="big" id="ov-inspect">👀 Study the board</button>
      <button class="big" id="ov-map">☰ Level map</button>
    </div>`);
  const next = $("ov-next"); if (next) next.onclick = () => { sfx.unlockLevel(); startLevel(S.levelIdx + 1); };
  const replay = $("ov-replay"); if (replay) replay.onclick = () => startLevel(S.levelIdx);
  const retry = $("ov-retry"); if (retry) retry.onclick = () => startLevel(S.levelIdx);
  const inspect = $("ov-inspect");
  if (inspect) inspect.onclick = () => { S.screen = "inspect"; hideOverlay(); setStatus("Dashed rings mark the differences that hid. Press Map or R to retry.", "hinty"); };
  $("ov-map").onclick = () => showMenu();
  updateHud();
}

/* ---------------- gameplay ---------------- */

function startLevel(idx) {
  S.levelIdx = idx;
  const cfg = diffCfg(), lv = level();
  S.found = new Set(); S.foundAt = new Map();
  S.score = 0; S.combo = 0; S.bestCombo = 0; S.mistakes = 0; S.hintsUsed = 0;
  S.maxHearts = cfg.hearts; S.hearts = cfg.hearts; S.hintsLeft = cfg.hints;
  S.timeTotal = Math.round(lv.time * cfg.timeMul);
  S.timeLeft = S.timeTotal;
  S.elapsed = 0; S.lastFindAt = -99; S.hintIdx = -1; S.hintUntil = 0;
  S.particles = []; S.floaters = []; S.wrongMarks = [];
  S.lastTickSecond = -1;
  S.screen = "playing";
  hideOverlay();
  setStatus(`${lv.name}: ${lv.diffs.length} differences hide in the twin. Good hunting!`);
  updateHud();
}

function burst(x, y, panel) {
  const cols = ["#ffd23e", "#ffb84d", "#ff6b8a", "#3fd0c9", "#fff3cf"];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 150;
    S.particles.push({
      panel, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
      life: 0, ttl: 0.65 + Math.random() * 0.5,
      r: 2 + Math.random() * 3.6, col: cols[i % cols.length],
    });
  }
}

function markAt(x, y, panel) {
  if (S.screen !== "playing") return "ignored";
  sfx.unlock();
  const lv = level(), cfg = diffCfg();
  let bestIdx = -1, bestDist = Infinity;
  lv.diffs.forEach((d, i) => {
    if (S.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r * cfg.hit && dist < bestDist) { bestDist = dist; bestIdx = i; }
  });
  if (bestIdx >= 0) {
    const d = lv.diffs[bestIdx];
    S.found.add(bestIdx);
    S.foundAt.set(bestIdx, performance.now() / 1000);
    if (S.hintIdx === bestIdx) S.hintIdx = -1;
    S.combo++;
    S.bestCombo = Math.max(S.bestCombo, S.combo);
    const quick = S.elapsed - S.lastFindAt < 9 && S.combo > 1;
    S.lastFindAt = S.elapsed;
    const pts = Math.round((100 * S.combo + (quick ? 50 : 0)) * cfg.scoreMul);
    S.score += pts;
    burst(d.x, d.y, 0); burst(d.x, d.y, 1);
    S.floaters.push({ panel, x: d.x, y: d.y - 14, text: `+${pts}${quick ? " ⚡" : ""}`, life: 0 });
    sfx.found(S.combo);
    if (remain() === 0) {
      setStatus(`Found — ${d.label}! That was the last one!`, "good");
      updateHud();
      setTimeout(() => { if (S.screen === "playing") finishLevel(true); }, 650);
    } else {
      setStatus(`Found — ${d.label}! ${remain()} to go.${S.combo >= 3 ? ` Combo ×${S.combo}!` : ""}`, "good");
    }
    updateHud();
    return "found";
  }
  // wrong tap
  S.mistakes++;
  S.combo = 0;
  S.hearts--;
  S.timeLeft = Math.max(0, S.timeLeft - cfg.penalty);
  S.score = Math.max(0, S.score - 50);
  S.wrongMarks.push({ panel, x, y, life: 0 });
  const frame = panel === 0 ? $("frame-a") : $("frame-b");
  frame.classList.remove("shake"); void frame.offsetWidth; frame.classList.add("shake");
  sfx.wrong();
  if (S.hearts > 0) setTimeout(() => sfx.heartLost(), 120);
  setStatus(`Nothing there — −${cfg.penalty}s and a heart lost. ${S.hearts} ${S.hearts === 1 ? "heart" : "hearts"} left.`, "bad");
  updateHud();
  if (S.hearts <= 0) finishLevel(false, "Your focus hearts ran out.");
  else if (S.timeLeft <= 0) finishLevel(false, "The last lantern guttered out.");
  return "wrong";
}

function useHint() {
  if (S.screen !== "playing" || S.hintsLeft <= 0 || remain() === 0) return;
  const unfound = level().diffs.map((d, i) => i).filter((i) => !S.found.has(i));
  S.hintIdx = unfound[Math.floor(Math.random() * unfound.length)];
  S.hintUntil = performance.now() / 1000 + 2.6;
  S.hintsLeft--; S.hintsUsed++;
  S.score = Math.max(0, S.score - 150);
  const d = level().diffs[S.hintIdx];
  const vert = d.y < PANEL_H / 3 ? "top" : d.y > (PANEL_H * 2) / 3 ? "bottom" : "middle";
  const horiz = d.x < PANEL_W / 3 ? "left" : d.x > (PANEL_W * 2) / 3 ? "right" : "centre";
  setStatus(`A lantern flares at the ${vert}-${horiz}… (−150 points)`, "hinty");
  sfx.hint();
  updateHud();
}

/* ---------------- drawing panels ---------------- */

function drawMarkers(c, now) {
  const lv = level();
  // hint ring
  if (S.hintIdx >= 0 && now < S.hintUntil && !S.found.has(S.hintIdx)) {
    const d = lv.diffs[S.hintIdx];
    const pulse = 1 + Math.sin(now * 9) * 0.16;
    c.save();
    c.strokeStyle = "#ffd23e"; c.lineWidth = 4;
    c.setLineDash([10, 7]); c.lineDashOffset = -now * 40;
    c.beginPath(); c.arc(d.x, d.y, d.r * 0.92 * pulse, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.fillStyle = "rgba(255,210,62,.14)";
    c.beginPath(); c.arc(d.x, d.y, d.r * 0.92 * pulse, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  // found markers: animated ring + check, identical on both panels
  for (const i of S.found) {
    const d = lv.diffs[i];
    const age = now - (S.foundAt.get(i) || now);
    const pop = age < 0.45 ? 1 + Math.sin((age / 0.45) * Math.PI) * 0.35 : 1;
    const rad = Math.max(24, d.r * 0.78) * pop;
    c.save();
    c.shadowColor = "rgba(255,170,60,.9)"; c.shadowBlur = 14;
    c.strokeStyle = "#ffb84d"; c.lineWidth = 4.4;
    c.beginPath(); c.arc(d.x, d.y, rad, 0, Math.PI * 2); c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = "#fff3cf"; c.lineWidth = 2;
    c.beginPath(); c.arc(d.x, d.y, rad - 4.4, 0, Math.PI * 2); c.stroke();
    // check badge
    const bx = d.x + rad * 0.72, by = d.y - rad * 0.72;
    c.beginPath(); c.arc(bx, by, 11, 0, Math.PI * 2);
    c.fillStyle = "#3fae5a"; c.fill();
    c.strokeStyle = "#eaffea"; c.lineWidth = 2.2; c.stroke();
    c.beginPath();
    c.moveTo(bx - 5, by + 0.5); c.lineTo(bx - 1.4, by + 4.4); c.lineTo(bx + 5.4, by - 4.4);
    c.strokeStyle = "#fff"; c.lineWidth = 3; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
    c.restore();
  }
  // reveal rings after a loss
  if (S.screen === "lost" || S.screen === "inspect") {
    lv.diffs.forEach((d, i) => {
      if (S.found.has(i)) return;
      c.save();
      c.strokeStyle = "#ffe97a"; c.lineWidth = 3.6;
      c.setLineDash([8, 6]); c.lineDashOffset = -now * 26;
      c.beginPath(); c.arc(d.x, d.y, Math.max(24, d.r * 0.8), 0, Math.PI * 2); c.stroke();
      c.restore();
    });
  }
}

function drawPanel(off, offCtx, visible, visCtx, variant, panel, now, t) {
  level().paint(offCtx, variant, t);
  drawMarkers(offCtx, now);
  // wrong-tap X marks (only on the panel tapped)
  for (const w of S.wrongMarks) {
    if (w.panel !== panel) continue;
    const a = Math.max(0, 1 - w.life / 0.85);
    offCtx.save();
    offCtx.globalAlpha = a;
    offCtx.strokeStyle = "#ff5d5d"; offCtx.lineWidth = 5; offCtx.lineCap = "round";
    const r = 13 + w.life * 16;
    offCtx.beginPath();
    offCtx.moveTo(w.x - r, w.y - r); offCtx.lineTo(w.x + r, w.y + r);
    offCtx.moveTo(w.x + r, w.y - r); offCtx.lineTo(w.x - r, w.y + r);
    offCtx.stroke();
    offCtx.restore();
  }
  // particles
  for (const p of S.particles) {
    if (p.panel !== panel) continue;
    const a = Math.max(0, 1 - p.life / p.ttl);
    offCtx.save(); offCtx.globalAlpha = a;
    offCtx.beginPath(); offCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    offCtx.fillStyle = p.col; offCtx.fill();
    offCtx.restore();
  }
  // floating score text
  for (const f of S.floaters) {
    if (f.panel !== panel) continue;
    const a = Math.max(0, 1 - f.life / 1.25);
    offCtx.save(); offCtx.globalAlpha = a;
    offCtx.font = "900 27px 'Avenir Next', system-ui, sans-serif";
    offCtx.textAlign = "center";
    offCtx.lineWidth = 5; offCtx.strokeStyle = "rgba(40,20,0,.75)";
    const yy = f.y - f.life * 46;
    offCtx.strokeText(f.text, f.x, yy);
    offCtx.fillStyle = "#ffd23e"; offCtx.fillText(f.text, f.x, yy);
    offCtx.restore();
  }
  visCtx.drawImage(off, 0, 0);
  // keyboard cursor
  if (S.cursor.visible && S.cursor.panel === panel && S.screen === "playing") {
    visCtx.save();
    visCtx.strokeStyle = "#fff"; visCtx.lineWidth = 2.6;
    visCtx.setLineDash([7, 6]); visCtx.lineDashOffset = -now * 30;
    visCtx.beginPath(); visCtx.arc(S.cursor.x, S.cursor.y, 24, 0, Math.PI * 2); visCtx.stroke();
    visCtx.setLineDash([]);
    visCtx.beginPath(); visCtx.arc(S.cursor.x, S.cursor.y, 3.4, 0, Math.PI * 2);
    visCtx.fillStyle = "#ffd23e"; visCtx.fill();
    visCtx.restore();
  }
  // magnifier lens
  if (S.lensOn && S.mouse.inside && S.mouse.panel === panel && S.screen === "playing") {
    const { x, y } = S.mouse, R = 82, src = 104;
    visCtx.save();
    visCtx.beginPath(); visCtx.arc(x, y, R, 0, Math.PI * 2); visCtx.clip();
    visCtx.drawImage(off, x - src / 2, y - src / 2, src, src, x - R, y - R, R * 2, R * 2);
    visCtx.restore();
    visCtx.save();
    visCtx.strokeStyle = "#ffb84d"; visCtx.lineWidth = 4.4;
    visCtx.shadowColor = "rgba(0,0,0,.55)"; visCtx.shadowBlur = 12;
    visCtx.beginPath(); visCtx.arc(x, y, R, 0, Math.PI * 2); visCtx.stroke();
    visCtx.shadowBlur = 0;
    visCtx.strokeStyle = "rgba(255,243,207,.9)"; visCtx.lineWidth = 1.8;
    visCtx.beginPath(); visCtx.arc(x, y, R - 4.4, 0, Math.PI * 2); visCtx.stroke();
    line2(visCtx, x - 12, y, x + 12, y); line2(visCtx, x, y - 12, x, y + 12);
    // handle
    visCtx.strokeStyle = "#8a5a2a"; visCtx.lineWidth = 11; visCtx.lineCap = "round";
    visCtx.beginPath();
    visCtx.moveTo(x + R * 0.7, y + R * 0.7);
    visCtx.lineTo(x + R * 0.7 + 34, y + R * 0.7 + 34);
    visCtx.stroke();
    visCtx.restore();
  }
}
function line2(c, x1, y1, x2, y2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = "rgba(255,184,77,.85)"; c.lineWidth = 2; c.stroke();
}

/* ---------------- main loop ---------------- */

let lastFrame = performance.now();
function frame(nowMs) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  const now = nowMs / 1000;
  const t = now; // shared scene animation clock

  if (S.screen === "playing") {
    S.elapsed += dt;
    S.timeLeft -= dt;
    const sec = Math.ceil(S.timeLeft);
    if (sec <= 10 && sec >= 1 && sec !== S.lastTickSecond) { S.lastTickSecond = sec; sfx.tick(); }
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      finishLevel(false, "The last lantern guttered out.");
    }
    if (Math.floor(nowMs / 200) !== Math.floor((nowMs - dt * 1000) / 200)) updateHud();
  }
  // particles / floaters / wrong marks age in every screen
  for (const p of S.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.vx *= 0.985; }
  S.particles = S.particles.filter((p) => p.life < p.ttl);
  for (const f of S.floaters) f.life += dt;
  S.floaters = S.floaters.filter((f) => f.life < 1.25);
  for (const w of S.wrongMarks) w.life += dt;
  S.wrongMarks = S.wrongMarks.filter((w) => w.life < 0.85);

  drawPanel(offA, offCtxA, canvasA, ctxA, 0, 0, now, t);
  drawPanel(offB, offCtxB, canvasB, ctxB, 1, 1, now, t);
}

/* ---------------- input ---------------- */

function panelCoords(ev, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * PANEL_W,
    y: ((ev.clientY - rect.top) / rect.height) * PANEL_H,
  };
}
[[canvasA, 0], [canvasB, 1]].forEach(([canvas, panel]) => {
  canvas.addEventListener("pointerdown", (ev) => {
    const { x, y } = panelCoords(ev, canvas);
    S.cursor = { panel, x, y, visible: false };
    markAt(x, y, panel);
  });
  canvas.addEventListener("pointermove", (ev) => {
    const { x, y } = panelCoords(ev, canvas);
    S.mouse = { panel, x, y, inside: true };
  });
  canvas.addEventListener("pointerleave", () => { S.mouse.inside = false; });
  canvas.addEventListener("focus", () => { S.cursor.panel = panel; });
});

$("btn-hint").addEventListener("click", useHint);
$("btn-lens").addEventListener("click", () => {
  S.lensOn = !S.lensOn;
  $("btn-lens").setAttribute("aria-pressed", String(S.lensOn));
  setStatus(S.lensOn ? "Magnifier on — hover a picture to zoom in." : "Magnifier off.", "hinty");
  sfx.click();
});
$("btn-pause").addEventListener("click", () => { if (S.screen === "playing") showPause(); });
$("btn-menu").addEventListener("click", () => { sfx.click(); showMenu(); });
$("btn-mute").addEventListener("click", () => {
  const muted = sfx.toggleMute();
  $("btn-mute").textContent = muted ? "🔇" : "🔊";
  $("btn-mute").setAttribute("aria-pressed", String(muted));
});

document.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  if (key === "m") { $("btn-mute").click(); return; }
  if (S.screen === "paused" && (key === "p" || key === "escape")) {
    S.screen = "playing"; hideOverlay(); updateHud(); return;
  }
  if (S.screen === "inspect" && key === "r") { startLevel(S.levelIdx); return; }
  if (S.screen !== "playing") return;
  if (key === "h") useHint();
  else if (key === "l") $("btn-lens").click();
  else if (key === "p" || key === "escape") showPause();
  else if (key.startsWith("arrow")) {
    ev.preventDefault();
    const step = ev.shiftKey ? 3 : 15;
    S.cursor.visible = true;
    if (key === "arrowleft") S.cursor.x = Math.max(8, S.cursor.x - step);
    if (key === "arrowright") S.cursor.x = Math.min(PANEL_W - 8, S.cursor.x + step);
    if (key === "arrowup") S.cursor.y = Math.max(8, S.cursor.y - step);
    if (key === "arrowdown") S.cursor.y = Math.min(PANEL_H - 8, S.cursor.y + step);
  } else if (key === "enter" || key === " ") {
    if (S.cursor.visible) { ev.preventDefault(); markAt(S.cursor.x, S.cursor.y, S.cursor.panel); }
  } else if (key === "tab") {
    S.cursor.panel = S.cursor.panel === 0 ? 1 : 0;
    S.cursor.visible = true;
  }
});

/* ---------------- boot ---------------- */

// Deep links for screenshots and playtesting: ?level=3&auto=1&difficulty=expert
const params = new URLSearchParams(location.search);
if (params.get("difficulty") && DIFFICULTIES[params.get("difficulty")]) S.difficulty = params.get("difficulty");
const startIdx = Math.min(LEVELS.length - 1, Math.max(0, Number(params.get("level") || 1) - 1));
S.levelIdx = startIdx;
S.timeTotal = Math.round(level().time * diffCfg().timeMul);
S.timeLeft = S.timeTotal;
S.maxHearts = diffCfg().hearts; S.hearts = S.maxHearts; S.hintsLeft = diffCfg().hints;
if (params.get("auto") === "1") startLevel(startIdx);
else showMenu();
updateHud();
requestAnimationFrame(frame);

// Test hooks: the playtest driver reads state and clicks for real.
window.__twin = {
  state: () => ({
    screen: S.screen, level: S.levelIdx, found: S.found.size,
    total: level().diffs.length, remain: remain(), score: S.score,
    hearts: S.hearts, hintsLeft: S.hintsLeft, timeLeft: Math.round(S.timeLeft),
    combo: S.combo, mistakes: S.mistakes,
  }),
  diffs: () => level().diffs.map((d, i) => ({ ...d, found: S.found.has(i) })),
  start: (i) => startLevel(i),
  hint: () => useHint(),
};
