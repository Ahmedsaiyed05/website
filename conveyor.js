// conveyor.js — the CI/CD conveyor in the cover.
// Commits ride a belt through build → test → scan → deploy. Each gate shows its tool and
// does its own work (gear, test progress, laser scan, terraform apply). Failed commits are
// kicked off the belt into a reject bin; passing ones ride a ramp into the prod server,
// which serves live traffic to users.
function createConveyor(cv, settings) {
  'use strict';
  var ctx = cv.getContext('2d');
  var reduce = settings.reduce;
  var C = settings.colors;
  var MONO = '"Geist Mono", ui-monospace, monospace';
  var TAU = Math.PI * 2;
  var sprites = {};
  var GATES = [
    { key: 'build', label: 'build', icon: 'docker' },
    { key: 'test', label: 'test', icon: 'githubactions' },
    { key: 'scan', label: 'scan', icon: 'trivy' },
    { key: 'deploy', label: 'deploy', icon: 'terraform' }
  ];
  GATES.forEach(function (g) { g.flash = 0; g.ok = true; g.kick = 0; });

  /* ---------------- story data ---------------- */
  var COMMITS = [
    'feat(infra): terraform vpc module', 'fix(nginx): raise proxy timeout', 'ci: cache docker layers',
    'chore(deps): bump base image', 'feat: cloud run autoscaling', 'fix(iam): least-privilege role',
    'perf: gzip static assets', 'feat: n8n alert webhook', 'fix(pm2): restart on oom',
    'ci: add sonarqube quality gate', 'feat: cloudflare waf rules', 'refactor: ansible roles'
  ];
  var FAILS = {
    test: ['2 failing tests', 'lint errors', 'test timeout'],
    scan: ['trivy: CVE-2024-3094 HIGH', 'secret detected in .env', 'snyk: vulnerable dep']
  };

  /* ---------------- state ---------------- */
  var W = 0, H = 0, dpr = 1, small = false, G = {};
  var pkgs = [], flyers = [], traffic = [], logs = [];
  var deployed = 0, rejected = 0, version = 0, now = 0, spawnT = 0, tread = 0;
  var serverFlash = 0, binShake = 0, binCount = 0, boost = 0, reqT = 0, reqCount = 0, reqRate = 0, reqWindow = 0;
  var users = [];

  function hash() { return Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'); }
  function log(icon, text, kind) { logs.unshift({ icon: icon, text: text, kind: kind }); if (logs.length > 4) logs.length = 4; }

  function layout() {
    var r = settings;
    W = r.width; H = r.height; small = W < 560;
    dpr = settings.dpr;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var s = small;
    G = {
      by: Math.round(H * 0.6), bh: s ? 10 : 14,
      x0: W * (s ? 0.05 : 0.05), x1: W * (s ? 0.62 : 0.66),
      pw: s ? 34 : 52, ph: s ? 14 : 18, gw: s ? 24 : 36,
      sw: s ? 40 : 58, sh: s ? 58 : 84,
      sx: W * (s ? 0.73 : 0.76), ux: W * (s ? 0.93 : 0.93)
    };
    var fx = s ? [0.15, 0.27, 0.39, 0.51] : [0.16, 0.28, 0.40, 0.53];
    GATES.forEach(function (g, i) { g.x = Math.round(W * fx[i]) + 0.5; });
    G.binX = s ? (GATES[2].x + GATES[3].x) / 2 : (GATES[1].x + GATES[2].x) / 2;
    G.binY = G.by + G.bh + (s ? 12 : 16);
    var n = s ? 3 : 4, span = G.sh * 0.95;
    users = [];
    for (var i = 0; i < n; i++) users.push({ y: G.by - G.sh / 2 + (i - (n - 1) / 2) * (span / (n - 1)), pulse: 0 });
  }

  function makePkg(x) {
    var r = Math.random();
    return {
      id: hash(), msg: COMMITS[Math.floor(Math.random() * COMMITS.length)], x: x,
      failAt: r < 0.2 ? 'test' : r < 0.32 ? 'scan' : null, passed: {}, built: false
    };
  }

  function seed() {
    pkgs = []; flyers = []; traffic = [];
    [0.1, 0.22, 0.34].forEach(function (f, i) {
      var p = makePkg(W * f + i);
      p.failAt = null;
      GATES.forEach(function (g) { if (g.x < p.x) p.passed[g.key] = true; });
      p.built = !!p.passed.build;
      pkgs.push(p);
    });
    logs = [];
    log('→', 'watching main' + (small ? '' : ' · ahmedsaiyed/infra'), 'info');
  }

  function gateOf(p) {
    for (var i = 0; i < GATES.length; i++) if (Math.abs(p.x - GATES[i].x) < G.gw / 2 + G.pw * 0.35) return GATES[i];
    return null;
  }

  /* ---------------- update ---------------- */
  function update(dt) {
    now += dt;
    var v = Math.max(44, W / 14);
    tread = (tread + v * dt) % 14;
    serverFlash = Math.max(0, serverFlash - dt * 1.6);
    binShake = Math.max(0, binShake - dt * 3);
    boost = Math.max(0, boost - dt);
    GATES.forEach(function (g) { g.flash = Math.max(0, g.flash - dt * 1.8); g.kick = Math.max(0, g.kick - dt * 3); });
    users.forEach(function (u) { u.pulse = Math.max(0, u.pulse - dt * 3); });

    // spawn
    spawnT -= dt;
    var crowded = pkgs.some(function (q) { return q.x < G.x0 + G.pw + 18; });
    if (spawnT <= 0 && !crowded) {
      spawnT = (small ? 2.2 : 1.7) + Math.random() * 0.7;
      var np = makePkg(G.x0 + G.pw / 2 + 4);
      pkgs.push(np);
      log('→', np.id + ' ' + (small ? np.msg.split(':')[0] : np.msg), 'info');
    }

    // ride, front to back so packages queue behind each other
    pkgs.sort(function (a, b) { return b.x - a.x; });
    for (var i = 0; i < pkgs.length; i++) {
      var p = pkgs[i], g = gateOf(p);
      var sp = v * (g ? 0.42 : 1);
      var nx = p.x + sp * dt;
      if (i > 0) nx = Math.min(nx, pkgs[i - 1].x - (G.pw + 8));
      p.x = Math.max(p.x, nx);
      p.g = g;
      for (var k = 0; k < GATES.length; k++) {
        var gt = GATES[k];
        if (!p.passed[gt.key] && p.x >= gt.x + G.gw / 2) {
          p.passed[gt.key] = true;
          gt.flash = 1;
          if (p.failAt === gt.key) {
            gt.ok = false; gt.kick = 1;
            rejected++; binCount++;
            var why = FAILS[gt.key][Math.floor(Math.random() * FAILS[gt.key].length)];
            log('✗', p.id + ' rejected · ' + why, 'bad');
            flyers.push({ kind: 'reject', p: p, t: 0, dur: 0.9, x0: p.x, y0: G.by - G.ph / 2 - 1, x1: G.binX, y1: G.binY + 4, rot: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2) });
            p.dead = true;
          } else {
            gt.ok = true;
            if (gt.key === 'build') { p.built = true; log('✓', p.id + ' image built · ' + (40 + Math.floor(Math.random() * 60)) + 'MB', 'ok'); }
            else if (gt.key === 'test') { var n = 38 + Math.floor(Math.random() * 12); log('✓', p.id + ' tests ' + n + '/' + n + ' passed', 'ok'); }
            else if (gt.key === 'scan') log('✓', p.id + ' scan clean · 0 vulns', 'ok');
            else if (gt.key === 'deploy') log('↑', p.id + ' terraform apply · rolling out', 'ok');
          }
          break;
        }
      }
      if (!p.dead && p.x >= G.x1 - G.pw / 2) {
        p.dead = true;
        flyers.push({ kind: 'ship', p: p, t: 0, dur: 0.85, x0: p.x, y0: G.by - G.ph / 2 - 1, x1: G.sx, y1: G.by - G.sh * 0.55 });
      }
    }
    pkgs = pkgs.filter(function (p) { return !p.dead; });

    // flyers: rejected (into the bin) and shipped (into the server)
    for (var f = flyers.length - 1; f >= 0; f--) {
      var fl = flyers[f];
      fl.t += dt;
      if (fl.t >= fl.dur) {
        if (fl.kind === 'reject') binShake = 1;
        else {
          deployed++; version++; serverFlash = 1; boost = 2.2;
          log('●', fl.p.id + ' live in prod · v1.4.' + version, 'ok');
        }
        flyers.splice(f, 1);
      }
    }

    // live traffic between the server and users
    reqT -= dt;
    var rate = 2.2 + (boost > 0 ? 5 : 0);
    if (reqT <= 0) {
      reqT = 1 / rate * (0.6 + Math.random() * 0.8);
      var u = Math.floor(Math.random() * users.length);
      traffic.push({ u: u, t: 0, dir: 'in', dur: 0.55 + Math.random() * 0.2 });
    }
    for (var q = traffic.length - 1; q >= 0; q--) {
      var tr = traffic[q];
      tr.t += dt;
      if (tr.t >= tr.dur) {
        if (tr.dir === 'in') { traffic[q] = { u: tr.u, t: 0, dir: 'out', dur: 0.45 + Math.random() * 0.15 }; reqCount++; }
        else { users[tr.u].pulse = 1; traffic.splice(q, 1); }
      }
    }
    reqWindow += dt;
    if (reqWindow >= 1) { reqRate = Math.round(reqCount / reqWindow * 40); reqCount = 0; reqWindow = 0; }
  }

  /* ---------------- drawing helpers ---------------- */
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function icon(name, cx, cy, size) {
    var s = sprites[name];
    if (s) ctx.drawImage(s, cx - size / 2, cy - size / 2, size, size);
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function gear(cx, cy, r, a) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var t0 = i / 8 * TAU, t1 = (i + 0.5) / 8 * TAU;
      ctx.lineTo(Math.cos(t0) * r * 1.3, Math.sin(t0) * r * 1.3);
      ctx.lineTo(Math.cos(t1) * r * 1.3, Math.sin(t1) * r * 1.3);
      ctx.lineTo(Math.cos(t1) * r, Math.sin(t1) * r);
      ctx.lineTo(Math.cos((i + 1) / 8 * TAU) * r, Math.sin((i + 1) / 8 * TAU) * r);
    }
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  function parcel(p, x, y, scale, rot, alpha, state) {
    var w = G.pw, h = G.ph;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    rr(-w / 2, -h / 2, w, h, 3);
    var col = state === 'bad' ? C.bad : p.passed.scan ? C.ok : C.fg;
    ctx.fillStyle = state === 'bad' ? C.bad : C.bg;
    ctx.globalAlpha = alpha * (state === 'bad' ? 0.18 : 1);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
    // container stripes once the image is built
    if (p.built && state !== 'bad') {
      ctx.globalAlpha = alpha * 0.35;
      ctx.beginPath();
      for (var sx = -w / 2 + 5; sx < w / 2 - 2; sx += 5) { ctx.moveTo(sx, -h / 2 + 2); ctx.lineTo(sx, -h / 2 + 4); }
      ctx.stroke();
      ctx.globalAlpha = alpha;
    }
    ctx.fillStyle = col;
    ctx.font = '500 ' + (small ? 8 : 9) + 'px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state === 'bad' ? '✗ ' + p.id.slice(0, small ? 3 : 5) : (small ? p.id.slice(0, 5) : p.id), 0, 1);
    ctx.restore();
  }

  /* ---------------- draw ---------------- */
  // Crew coordinates are relative to the underside of the belt, facing right.
  function drawCrew() {
    var scale = Math.min(1.15, (H - G.by - G.bh - 8) / 70, W / 445);
    var test = GATES[1], scan = GATES[2];
    var result = test.flash > scan.flash ? test : scan;

    function line(points, paint, thickness) {
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (var i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.strokeStyle = paint;
      ctx.lineWidth = thickness;
      ctx.stroke();
    }

    function circle(x, y, radius, fill, stroke) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    function helmet(accent) {
      circle(0, 0, 6.2, C.bg, C.fg);
      circle(3.6, 0, .6, C.fg, C.fg);
      ctx.beginPath();
      ctx.arc(0, -2, 6.8, Math.PI, TAU);
      ctx.fillStyle = accent; ctx.fill();
      line([-7, -2, 9, -2], accent, 2);
      line([-1, -8, -1, -5], C.bg, 1);
    }

    // The deploy technician braces on two rungs and adjusts the gate's lower mount.
    function ladderTech(x) {
      ctx.save();
      ctx.translate(x, G.by + G.bh);
      ctx.scale(scale, scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      var accent = '#a78bfa';
      var turn = reduce ? 0 : Math.sin(now * 4.2);
      var gripX = -12 + turn * 5;
      var gripY = Math.sqrt(15 * 15 - (gripX + 14) * (gripX + 14));

      line([-4, 67, 26, 67], C.line, 2);
      for (var rail = -12; rail <= 8; rail += 20) {
        line([rail, 2, rail + 13, 66], C.muted, 2.2);
        line([rail + 12, 64, rail + 13, 66], accent, 3);
      }
      for (var y = 9; y < 66; y += 10) {
        var left = -12 + (y - 2) * 13 / 64;
        line([left, y, left + 20, y], C.muted, 1.6);
      }

      // Boots stay planted as the technician leans into each turn.
      line([9, 33, 17, 43, 14, 56], C.muted, 4.5);
      line([15, 57, 9, 57], C.fg, 3);
      line([4, 33, -4, 37, 2, 46], C.fg, 4.5);
      line([3, 47, -3, 47], C.fg, 3);
      ctx.save();
      ctx.translate(7, 34);
      ctx.rotate(-.18 + turn * .05);
      rr(-6, -17, 13, 19, 3);
      ctx.fillStyle = C.chip; ctx.fill();
      ctx.strokeStyle = C.fg; ctx.lineWidth = 1.4; ctx.stroke();
      line([-5, -4, 6, -4], accent, 2.5);
      line([3, -15, 3, -6], accent, 1.8);
      ctx.translate(0, -23);
      ctx.scale(-.9, .9);
      ctx.rotate(-.38 + turn * .09);
      helmet(accent);
      ctx.restore();

      line([9, 21, 17, 27, 14, 32], C.fg, 3);
      circle(14, 32, 1.7, C.chip, C.fg);
      line([1, 21, -6, 24 + turn * 2, gripX, gripY], C.fg, 3);
      line([-14, 0, gripX, gripY], C.bg, 4);
      line([-14, 0, gripX, gripY], accent, 2);
      circle(-14, 0, 3, C.chip, C.muted);
      circle(-14, 0, .9, GATES[3].flash > 0 ? C.ok : accent, accent);
      circle(gripX, gripY, 2, C.bg, C.fg);
      ctx.restore();
    }

    function person(x, direction, kneeling, accent, phase, flash, failed) {
      ctx.save();
      ctx.translate(x, G.by + G.bh);
      ctx.scale(direction * scale, scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      var cycle = now * 2.4 + phase;
      // Keep the wrist on a continuous path even when a result arrives mid-stroke.
      var writing = reduce ? 0.7 : (1 + Math.sin(cycle)) / 2;
      var reach = Math.sin(now * 3.2);
      var hip = kneeling ? 49 : 39;

      // Boots, trouser legs and a bent knee resting on the ground.
      line([-15, 67, 17, 67], C.line, 2);
      if (kneeling) {
        line([-3, hip, 0, 63, -15, 63], C.muted, 5);
        line([-15, 64, -17, 58], C.fg, 3);
        line([3, hip, 14, 47, 15, 63], C.fg, 5);
        line([14, 65, 20, 65], C.fg, 3);
      } else {
        line([-3, hip, -6, 64], C.muted, 5);
        line([3, hip, 6, 64], C.fg, 5);
        line([-7, 65, -1, 65], C.muted, 3);
        line([5, 65, 12, 65], C.fg, 3);
      }

      ctx.translate(0, hip);
      ctx.rotate(kneeling ? .2 + reach * .04 : .025 * Math.sin(cycle));
      rr(-7, -20, 14, 22, 4);
      ctx.fillStyle = C.chip; ctx.fill();
      ctx.strokeStyle = C.fg; ctx.lineWidth = 1.4; ctx.stroke();
      line([-6, -5, 6, -5], accent, 2.5);
      line([3, -18, 3, -7], accent, 1.7);

      // Turn from the equipment to the notebook as a result comes in.
      ctx.save();
      ctx.translate(1, -26);
      ctx.rotate(kneeling ? -.55 : -.42 + writing * .94);
      helmet(accent);
      ctx.restore();

      if (kneeling) {
        line([-4, -15, -7, -5, 10, -3], C.fg, 3);
        // A wrench pivots at a fixed bolt under the moving tread.
        var boltX = x + 22 * scale;
        ctx.restore();
        ctx.save();
        ctx.translate(boltX, G.by + G.bh + 1);
        ctx.scale(scale, scale);
        var grip = -3 + reach * 4;
        line([-12, 35, -5, 29, grip, 16], C.fg, 3);
        line([grip, 17, 0, 0], C.muted, 3);
        circle(0, 0, 3, C.chip, C.muted);
        circle(grip, 16, 2, C.bg, C.fg);
      } else {
        line([5, -15, 10, -6, 19, -10], C.muted, 3);
        // Tilt the pad towards its owner and move the pen tip along the paper.
        ctx.save();
        ctx.translate(16, -14);
        ctx.rotate(.32);
        rr(-5, -7, 11, 15, 1.5);
        ctx.fillStyle = C.bg; ctx.fill();
        ctx.strokeStyle = C.fg; ctx.lineWidth = 1.3; ctx.stroke();
        line([-2, -7, 2, -7], accent, 2.5);
        for (var row = -3; row <= 3; row += 3) line([-3, row, 3, row], C.muted, .9);
        ctx.restore();
        var tip = 16 + writing * 1.6 * Math.sin(now * 8 + phase);
        var penY = -16 + 3 * writing;
        var wristX = tip - 5, wristY = penY - 4;
        line([-4, -14, 1, -6, wristX, wristY], C.fg, 3);
        circle(wristX, wristY, 1.8, C.bg, C.fg);
        var pen = [tip - 10, penY - 8, tip, penY];
        line(pen, C.bg, 4);
        line(pen, accent, 2.2);
        if (flash > 0) {
          ctx.globalAlpha = flash;
          if (failed) {
            line([11, -30, 17, -24], C.bad, 1.6);
            line([17, -30, 11, -24], C.bad, 1.6);
          } else {
            line([10, -27, 13, -24, 19, -31], accent, 1.6);
          }
        }
      }
      ctx.restore();
    }

    person(Math.max(W * .16, G.x0 + (small ? 49 : 62)), 1, true, C.warn, 0, 0);
    person(small ? W * .32 : scan.x + 20 * scale, small ? 1 : -1, false,
      C.laser, 0, result.flash, !result.ok);
    ladderTech(small ? W * .58 : GATES[3].x + 25 * scale);
    var serverX = small ? G.sx - 10 * scale : G.sx - G.sw / 2 - 26 * scale;
    person(serverX, 1, false, C.ok, 2.6, serverFlash);
  }

  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    var by = G.by, bh = G.bh, x0 = G.x0, x1 = G.x1, gw = G.gw;

    // belt + moving tread + rollers
    ctx.lineWidth = 1;
    rr(x0, by, x1 - x0, bh, bh / 2);
    ctx.fillStyle = C.chip; ctx.fill(); ctx.strokeStyle = C.muted; ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.save(); rr(x0, by, x1 - x0, bh, bh / 2); ctx.clip();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
    for (var tx = x0 - 14 + tread; tx < x1 + 14; tx += 14) { ctx.beginPath(); ctx.moveTo(tx, by + 2); ctx.lineTo(tx - 5, by + bh - 2); ctx.stroke(); }
    ctx.restore();
    ctx.lineWidth = 1;
    [x0 + bh / 2, x1 - bh / 2].forEach(function (cx) {
      var r = bh / 2 - 2, a = (tread / 14) * TAU;
      ctx.beginPath(); ctx.arc(cx, by + bh / 2, r, 0, TAU); ctx.strokeStyle = C.muted; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, by + bh / 2); ctx.lineTo(cx + Math.cos(a) * r, by + bh / 2 + Math.sin(a) * r); ctx.stroke();
    });
    ctx.font = '500 ' + (small ? 9 : 10) + 'px ' + MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = C.muted;
    ctx.fillText('git push', x0, by + bh + 12);

    // ramp from the belt up into the server
    var sLeft = G.sx - G.sw / 2, sTop = by + bh - G.sh;
    ctx.setLineDash([3, 4]); ctx.strokeStyle = C.muted; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.moveTo(x1 - 2, by + 2); ctx.quadraticCurveTo((x1 + sLeft) / 2, by - G.sh * 0.6, sLeft - 2, sTop + G.sh * 0.45); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;

    // reject bin
    var bw = small ? 30 : 42, bH = small ? 18 : 24, shake = Math.sin(now * 60) * binShake * 2;
    ctx.save(); ctx.translate(G.binX + shake, G.binY);
    ctx.strokeStyle = C.bad; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(-bw / 2, 0); ctx.lineTo(-bw / 2 + 4, bH); ctx.lineTo(bw / 2 - 4, bH); ctx.lineTo(bw / 2, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-bw / 2 - 3, 0); ctx.lineTo(bw / 2 + 3, 0); ctx.stroke();
    for (var bi = -1; bi <= 1; bi++) { ctx.beginPath(); ctx.moveTo(bi * bw / 5, 4); ctx.lineTo(bi * bw / 6, bH - 4); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.bad; ctx.textAlign = 'center';
    ctx.font = '500 ' + (small ? 8 : 9) + 'px ' + MONO;
    ctx.fillText('rejected · ' + binCount, 0, bH + 9);
    ctx.restore();

    // parcels on the belt
    pkgs.forEach(function (p) { parcel(p, p.x, by - G.ph / 2 - 1, 1, 0, 1); });

    // gates (frame + tool badge + per-stage work)
    GATES.forEach(function (g) {
      var gx = g.x, top = by - (small ? 32 : 40), busy = pkgs.some(function (p) { return p.g === g; });
      var col = g.flash > 0 ? (g.ok ? C.ok : C.bad) : busy ? C.fg : C.muted;
      ctx.strokeStyle = col; ctx.lineWidth = g.flash > 0 ? 1.5 : 1; ctx.globalAlpha = g.flash > 0 || busy ? 1 : 0.75;
      ctx.beginPath();
      ctx.moveTo(gx - gw / 2, by + bh + 3); ctx.lineTo(gx - gw / 2, top); ctx.lineTo(gx + gw / 2, top); ctx.lineTo(gx + gw / 2, by + bh + 3);
      ctx.stroke();
      if (g.flash > 0) { ctx.globalAlpha = g.flash * 0.16; ctx.fillStyle = col; ctx.fillRect(gx - gw / 2, top, gw, by - top); }
      ctx.globalAlpha = 1;
      // tool badge
      var bs = small ? 14 : 18, byy = top - bs / 2 - 2;
      rr(gx - bs / 2 - 2, byy - bs / 2 - 2, bs + 4, bs + 4, 4);
      ctx.fillStyle = C.bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
      icon(g.icon, gx, byy, bs - 4);
      ctx.fillStyle = g.flash > 0 ? col : C.fg; ctx.textAlign = 'center';
      ctx.font = '500 ' + (small ? 9 : 10) + 'px ' + MONO;
      ctx.fillText(g.label, gx, byy - bs / 2 - 9);

      // stage-specific work while a package is inside
      var inside = pkgs.filter(function (p) { return p.g === g; })[0];
      if (g.key === 'build' && inside && !reduce) {
        ctx.strokeStyle = C.fg; ctx.globalAlpha = 0.8;
        gear(gx + gw / 2 + (small ? 7 : 10), top + (small ? 6 : 8), small ? 3 : 4, now * 4);
        ctx.globalAlpha = 1;
      }
      if (g.key === 'test' && inside) {
        var prog = Math.min(1, Math.max(0, (inside.x - (gx - gw / 2 - G.pw * 0.35)) / (gw + G.pw * 0.7)));
        var tw = gw - 6;
        ctx.strokeStyle = C.line; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(gx - tw / 2, top + 6); ctx.lineTo(gx + tw / 2, top + 6); ctx.stroke();
        ctx.strokeStyle = inside.failAt === 'test' && prog > 0.6 ? C.bad : C.ok;
        ctx.beginPath(); ctx.moveTo(gx - tw / 2, top + 6); ctx.lineTo(gx - tw / 2 + tw * prog, top + 6); ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (g.key === 'scan' && inside) {
        // laser: a cone from the emitter and a bright line sweeping over the parcel
        var failing = inside.failAt === 'scan';
        var lc = failing && Math.sin(now * 20) > 0 ? C.bad : C.laser;
        var py = by - G.ph / 2 - 1, sweep = py + Math.sin(now * (reduce ? 0 : 9)) * (G.ph / 2 + 2);
        var grad = ctx.createLinearGradient(gx, top, gx, sweep);
        grad.addColorStop(0, lc); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.45; ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(gx - 2, top + 2); ctx.lineTo(inside.x - G.pw / 2 - 2, sweep); ctx.lineTo(inside.x + G.pw / 2 + 2, sweep); ctx.lineTo(gx + 2, top + 2); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.shadowColor = lc; ctx.shadowBlur = 14;
        ctx.strokeStyle = lc; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(inside.x - G.pw / 2 - 5, sweep); ctx.lineTo(inside.x + G.pw / 2 + 5, sweep); ctx.stroke();
        // faint after-image lines trailing the sweep
        ctx.shadowBlur = 0; ctx.lineWidth = 1;
        for (var tl = 1; tl <= 2; tl++) {
          ctx.globalAlpha = 0.35 / tl;
          var ty = py + Math.sin(now * (reduce ? 0 : 9) - tl * 0.35) * (G.ph / 2 + 2);
          ctx.beginPath(); ctx.moveTo(inside.x - G.pw / 2 - 3, ty); ctx.lineTo(inside.x + G.pw / 2 + 3, ty); ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = lc; ctx.beginPath(); ctx.arc(gx, top + 2, 2.5, 0, TAU); ctx.fill();
        if (!small) {
          ctx.font = '500 9px ' + MONO; ctx.textAlign = 'left';
          ctx.fillText(failing ? '⚠ CVE found' : 'scanning…', gx + gw / 2 + 5, top + 8);
          ctx.textAlign = 'center';
        }
      }
      if (g.key === 'deploy' && inside && !reduce) {
        ctx.strokeStyle = C.ok; ctx.globalAlpha = 0.7;
        for (var d = 0; d < 3; d++) {
          var ph = ((now * 1.5 + d / 3) % 1);
          ctx.globalAlpha = 0.7 * (1 - ph);
          ctx.beginPath(); ctx.arc(gx, top + 4, 3 + ph * 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // kicker arm that throws failed builds off the belt
      if (g.kick > 0) {
        var ext = Math.sin(g.kick * Math.PI) * (small ? 14 : 20);
        ctx.strokeStyle = C.bad; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gx + gw / 2, by - G.ph * 0.6); ctx.lineTo(gx + gw / 2 + ext, by - G.ph * 0.6); ctx.stroke();
        ctx.fillStyle = C.bad; ctx.fillRect(gx + gw / 2 + ext - 1, by - G.ph * 1.1, 3, G.ph);
        ctx.lineWidth = 1;
      }
    });

    // flying parcels
    flyers.forEach(function (fl) {
      var t = Math.min(1, fl.t / fl.dur), e = ease(t);
      if (fl.kind === 'reject') {
        var x = fl.x0 + (fl.x1 - fl.x0) * e;
        var y = fl.y0 + (fl.y1 - fl.y0) * t * t - Math.sin(t * Math.PI) * (small ? 22 : 34);
        parcel(fl.p, x, y, 1 - t * 0.35, fl.rot * t, 1 - t * 0.2, 'bad');
      } else {
        var cx = (fl.x0 + fl.x1) / 2, cy = Math.min(fl.y0, fl.y1) - G.sh * 0.35;
        var sx = (1 - e) * (1 - e) * fl.x0 + 2 * (1 - e) * e * cx + e * e * fl.x1;
        var sy = (1 - e) * (1 - e) * fl.y0 + 2 * (1 - e) * e * cy + e * e * fl.y1;
        parcel(fl.p, sx, sy, 1 - e * 0.65, 0, 1 - e * 0.5);
      }
    });

    // prod server rack
    var sw = G.sw, sh = G.sh, units = small ? 3 : 4, uh = (sh - 12) / units;
    ctx.save();
    if (serverFlash > 0) { ctx.shadowColor = C.ok; ctx.shadowBlur = 18 * serverFlash; }
    rr(sLeft, sTop, sw, sh, 4);
    ctx.fillStyle = C.bg; ctx.fill();
    ctx.strokeStyle = serverFlash > 0 ? C.ok : C.fg; ctx.lineWidth = serverFlash > 0 ? 1.5 : 1; ctx.stroke();
    ctx.restore();
    for (var ui = 0; ui < units; ui++) {
      var uy = sTop + 6 + ui * uh;
      rr(sLeft + 4, uy, sw - 8, uh - 3, 2);
      ctx.strokeStyle = C.line; ctx.stroke();
      for (var led = 0; led < 3; led++) {
        var on = reduce ? led === 0 : Math.sin(now * (5 + led * 3 + ui * 1.7) + ui * 2 + led) > (boost > 0 ? -0.2 : 0.3);
        ctx.fillStyle = led === 2 && serverFlash > 0 ? C.ok : on ? (led === 1 ? C.warn : C.ok) : C.line;
        ctx.beginPath(); ctx.arc(sLeft + 9 + led * 6, uy + (uh - 3) / 2, 1.6, 0, TAU); ctx.fill();
      }
      // activity bar
      var act = reduce ? 0.5 : (0.35 + 0.35 * Math.sin(now * 3 + ui) + (boost > 0 ? 0.3 : 0));
      ctx.fillStyle = C.muted; ctx.globalAlpha = 0.5;
      ctx.fillRect(sLeft + sw - 8 - (sw * 0.35) * Math.min(1, act), uy + (uh - 3) / 2 - 1, (sw * 0.35) * Math.min(1, act), 2);
      ctx.globalAlpha = 1;
    }
    icon('nginx', G.sx, sTop - (small ? 9 : 12), small ? 11 : 14);
    ctx.fillStyle = C.ok; ctx.textAlign = 'center';
    ctx.font = '500 ' + (small ? 9 : 10) + 'px ' + MONO;
    ctx.fillText(small ? 'prod · v1.4.' + version : 'prod', G.sx, sTop - (small ? 22 : 28));
    ctx.fillStyle = C.muted; ctx.font = '400 ' + (small ? 8 : 9) + 'px ' + MONO;
    if (!small) ctx.fillText('v1.4.' + version, G.sx, by + bh + 12);

    // users + live traffic
    var sRight = sLeft + sw, ur = small ? 3 : 4;
    users.forEach(function (u) {
      ctx.setLineDash([2, 4]); ctx.strokeStyle = C.line;
      ctx.beginPath(); ctx.moveTo(sRight + 2, sTop + sh / 2); ctx.lineTo(G.ux - ur * 2.5, u.y); ctx.stroke();
      ctx.setLineDash([]);
      var c = u.pulse > 0 ? C.ok : C.fg;
      ctx.strokeStyle = c; ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(G.ux, u.y - ur * 0.8, ur, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(G.ux, u.y + ur * 2.2, ur * 1.7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      if (u.pulse > 0 && !small) { ctx.globalAlpha = u.pulse; ctx.font = '400 8px ' + MONO; ctx.textAlign = 'left'; ctx.fillText('200', G.ux + ur * 2.2, u.y - ur); ctx.globalAlpha = 1; }
    });
    traffic.forEach(function (tr) {
      var u = users[tr.u], t = Math.min(1, tr.t / tr.dur);
      var ax = G.ux - ur * 2.5, ay = u.y, bx = sRight + 2, byy = sTop + sh / 2;
      if (tr.dir === 'out') { var tmpx = ax, tmpy = ay; ax = bx; ay = byy; bx = tmpx; byy = tmpy; }
      ctx.fillStyle = tr.dir === 'in' ? C.muted : C.ok;
      ctx.beginPath(); ctx.arc(ax + (bx - ax) * t, ay + (byy - ay) * t, 1.8, 0, TAU); ctx.fill();
    });
    ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.font = '400 ' + (small ? 8 : 9) + 'px ' + MONO;
    ctx.fillText((reqRate || 88) + ' req/s', G.ux, by + bh + 12);

    drawCrew();

    // log console (top-left)
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '400 ' + (small ? 9.5 : 11) + 'px ' + MONO;
    var lx = small ? 12 : 18, ly = small ? 20 : 24, lh = small ? 13 : 15, maxL = small ? 3 : 4;
    logs.slice(0, maxL).forEach(function (l, i) {
      ctx.globalAlpha = i === 0 ? 1 : Math.max(0.25, 0.75 - i * 0.2);
      ctx.fillStyle = l.kind === 'bad' ? C.bad : l.kind === 'ok' ? C.ok : C.muted;
      ctx.fillText(l.icon, lx, ly + i * lh);
      ctx.fillStyle = i === 0 ? C.fg : C.muted;
      ctx.fillText(l.text, lx + (small ? 12 : 14), ly + i * lh);
    });
    ctx.globalAlpha = 1;

    // counters (top-right)
    ctx.textAlign = 'right';
    var rx = W - (small ? 12 : 18);
    ctx.fillStyle = C.ok; ctx.fillText('● ' + deployed + ' shipped', rx, ly);
    ctx.fillStyle = C.bad; ctx.fillText('✗ ' + rejected + ' rejected', rx, ly + lh);
    ctx.fillStyle = C.muted; ctx.globalAlpha = 0.8; ctx.font = '400 10px ' + MONO;
    ctx.fillText('PIPELINE_01 · main', rx, H - (small ? 6 : 12));
    ctx.globalAlpha = 1;
  }

  /* ---------------- loop ---------------- */
  layout(); seed();
  var visible = true, last = 0, raf = 0;
  function frame(t) {
    raf = 0;
    if (!visible) return;
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    update(dt); draw();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(frame); } }
  if (reduce) {
    log('✓', pkgs[1].id + ' tests passed', 'ok'); log('●', 'live in prod · v1.4.0', 'ok');
    draw();
  } else start();

  return function receive(message) {
    if (message.redraw) {
      draw();
    } else if (message.bitmap) {
      sprites[message.name] = message.bitmap;
      if (reduce) draw();
    } else if (message.settings) {
      settings = message.settings;
      C = settings.colors;
      if (settings.width !== W || settings.height !== H || settings.dpr !== dpr) {
        var oldW = W;
        layout();
        if (Math.abs(oldW - W) > 40) seed();
      }
      draw();
    } else {
      visible = message.visible;
      if (visible) start();
    }
  };
}

if (typeof document === 'undefined') {
  self.onmessage = function ({data}) {
    const receive = createConveyor(data.surface, data.settings);
    self.onmessage = event => receive(event.data);
    self.postMessage('ready');
    const mono = new FontFace('Geist Mono', 'url(assets/geist-mono.woff2)', {weight:'400 500'});
    self.fonts.add(mono);
    mono.load().then(() => receive({redraw:true})).catch(() => {});
  };
}
