(() => {
  // main.ts
  var I18N = { "en": { "controls": "Controls", "setup": "Setup", "cols": "Invader columns", "speed": "March speed", "score": "Score", "best": "Best", "wave": "Wave", "start": "\u25B6 Start", "reset": "\u21BB Reset", "press": "\u2190 \u2192 move \xB7 space fire \xB7 touch buttons", "over": "Game over", "win": "Wave cleared!" }, "de": { "controls": "Steuerung", "setup": "Einstellungen", "cols": "Invader-Spalten", "speed": "Marschtempo", "score": "Punkte", "best": "Rekord", "wave": "Welle", "start": "\u25B6 Start", "reset": "\u21BB Reset", "press": "\u2190 \u2192 bewegen \xB7 Leertaste feuern \xB7 Touch-Buttons", "over": "Game Over", "win": "Welle geschafft!" } };
  var lang = localStorage.getItem("lang") || "en";
  var t = (k) => I18N[lang][k] || k;
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i]").forEach((el) => el.textContent = t(el.dataset.i));
    document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  }
  document.querySelectorAll(".lang button").forEach((b) => b.onclick = () => {
    lang = b.dataset.lang;
    localStorage.setItem("lang", lang);
    applyLang();
  });
  var cv = document.getElementById("cv");
  var ctx = cv.getContext("2d");
  var $ = (id) => document.getElementById(id);
  var W;
  var H;
  var ship;
  var invaders;
  var bullets;
  var ebullets;
  var score = 0;
  var best = +(localStorage.getItem("pi-best") || 0);
  var wave = 1;
  var alive = false;
  var raf = null;
  var last = 0;
  var dir = 1;
  var invShot = 0;
  $("best").textContent = best;
  var COLS = 10;
  var ROWS = 3;
  var SPEEDS = { slow: 60, normal: 38, fast: 22 };
  function resize() {
    const r = cv.parentElement.getBoundingClientRect();
    W = cv.width = r.width * devicePixelRatio;
    H = cv.height = r.height * devicePixelRatio;
  }
  addEventListener("resize", resize);
  resize();
  function spawn() {
    invaders = [];
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) invaders.push({ x: W * 0.1 + j * W * 0.07, y: H * 0.12 + i * H * 0.07, w: W * 0.05, h: H * 0.045, hp: 1, alive: true });
    ship = { x: W / 2, y: H * 0.88, w: W * 0.07, h: H * 0.04 };
    bullets = [];
    ebullets = [];
    invShot = 0;
  }
  function reset() {
    score = 0;
    wave = 1;
    $("score").textContent = 0;
    $("wave").textContent = 1;
    alive = false;
    clearAnimationFrame(raf);
    $("overlay").style.display = "flex";
    spawn();
    draw();
  }
  function start() {
    alive = true;
    $("overlay").style.display = "none";
    last = performance.now();
    loop(last);
  }
  function fire() {
    if (bullets.length < 3) bullets.push({ x: ship.x + ship.w / 2, y: ship.y, r: H * 8e-3 });
  }
  function loop(ts) {
    if (!alive) return;
    const dt = Math.min(40, ts - last) / 16.7;
    last = ts;
    ship.vx = (ship.vx || 0) * 0.85;
    ship.x += ship.vx * dt;
    if (ship.x < 0) ship.x = 0;
    if (ship.x + ship.w > W) ship.x = W - ship.w;
    const step = SPEEDS[$("speed").value] / (1 + wave * 0.15) * dt;
    let hitEdge = false;
    for (const v of invaders) {
      if (!v.alive) continue;
      v.x += dir * step;
      if (v.x < W * 0.03 || v.x + v.w > W * 0.97) hitEdge = true;
    }
    if (hitEdge) {
      dir *= -1;
      for (const v of invaders) if (v.alive) v.y += H * 0.015;
    }
    invShot += dt;
    if (invShot > SPEEDS[$("speed").value] * 2.2) {
      invShot = 0;
      const alive2 = invaders.filter((v) => v.alive);
      if (alive2.length && Math.random() < 0.7) {
        const s = alive2[Math.floor(Math.random() * alive2.length)];
        ebullets.push({ x: s.x + s.w / 2, y: s.y + s.h, r: H * 7e-3 });
      }
    }
    for (const b of bullets) {
      b.y -= H * 0.012 * dt;
      if (b.y < 0) b.dead = true;
    }
    for (const b of ebullets) {
      b.y += H * 9e-3 * dt;
      if (b.y > H) b.dead = true;
    }
    for (const b of bullets) {
      if (b.dead) continue;
      for (const v of invaders) {
        if (v.alive && b.x > v.x && b.x < v.x + v.w && b.y > v.y && b.y < v.y + v.h) {
          v.hp--;
          b.dead = true;
          if (v.hp <= 0) {
            v.alive = false;
            score += 100;
          }
          break;
        }
      }
    }
    bullets = bullets.filter((b) => !b.dead);
    ebullets = ebullets.filter((b) => !b.dead);
    for (const b of ebullets) {
      if (b.x > ship.x && b.x < ship.x + ship.w && b.y > ship.y && b.y < ship.y + ship.h) {
        die();
        return;
      }
    }
    if (invaders.some((v) => v.alive && v.y + v.h > ship.y - 4)) {
      die();
      return;
    }
    if (invaders.every((v) => !v.alive)) {
      wave++;
      $("wave").textContent = wave;
      score += 500;
      spawn();
    }
    $("score").textContent = score;
    draw();
    raf = requestAnimationFrame(loop);
  }
  function draw() {
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.25)";
    for (let i = 0; i < 40; i++) {
      const sx = i * 97 % W, sy = i * 57 % (H * 0.5);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.fillStyle = "#7dffb0";
    for (const v of invaders) {
      if (!v.alive) continue;
      ctx.fillStyle = v.hp > 1 ? "#ff5d8f" : "#7dffb0";
      ctx.fillRect(v.x, v.y, v.w, v.h);
      ctx.fillRect(v.x + v.w * 0.2, v.y + v.h * 0.3, v.w * 0.6, v.h * 0.4);
    }
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(ship.x + ship.w / 2, ship.y);
    ctx.lineTo(ship.x, ship.y + ship.h);
    ctx.lineTo(ship.x + ship.w, ship.y + ship.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd23f";
    for (const b of bullets) ctx.fillRect(b.x - 2, b.y - 8, 4, 10);
    ctx.fillStyle = "#ff5d5d";
    for (const b of ebullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, 7);
      ctx.fill();
    }
  }
  function die() {
    alive = false;
    clearAnimationFrame(raf);
    if (score > best) {
      best = score;
      localStorage.setItem("pi-best", best);
      $("best").textContent = best;
    }
    $("overlay").querySelector("p").textContent = t("over") + " \u2014 " + score;
  }
  addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") ship.vx = -W * 4e-3;
    if (e.key === "ArrowRight") ship.vx = W * 4e-3;
    if (e.key === " ") {
      e.preventDefault();
      if (!alive) start();
      else fire();
    }
  });
  cv.addEventListener("touchmove", (e) => {
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    ship.x = (e.touches[0].clientX - r.left) / r.width * W - ship.w / 2;
  }, { passive: false });
  cv.addEventListener("click", () => {
    if (alive) fire();
  });
  $("start").onclick = start;
  $("reset").onclick = reset;
  ["cols", "speed"].forEach((id) => $(id).addEventListener("change", () => {
    spawn();
    draw();
  }));
  spawn();
  draw();
  applyLang();
})();
